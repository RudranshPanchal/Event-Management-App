import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { mkdtemp, realpath, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import mongoose from 'mongoose';

const mongoUri = process.env.FIELDNOTE_TEST_MONGODB_URI;

test('organizer lifecycle, concurrent registrations, CSV, and event deletion', {
  skip: !mongoUri && 'Set FIELDNOTE_TEST_MONGODB_URI to a local test replica set.',
  timeout: 30000,
}, async (t) => {
  const database = `fieldnote_test_${randomUUID().replaceAll('-', '')}`;
  const target = new URL(mongoUri);
  assert.equal(target.protocol, 'mongodb:');
  assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(target.hostname), 'Use a local test MongoDB replica set.');
  const tempRoot = await realpath(tmpdir());
  const scratch = await realpath(await mkdtemp(path.join(tempRoot, 'fieldnote-test-')));
  const originalDirectory = process.cwd();
  let server;
  t.after(async () => {
    try {
      if (server?.listening) await new Promise((resolve) => server.close(resolve));
      if (mongoose.connection.readyState === 1 && mongoose.connection.name === database) {
        await mongoose.connection.dropDatabase();
      }
    } finally {
      await mongoose.disconnect();
      process.chdir(originalDirectory);
      if (path.dirname(scratch) === tempRoot && path.basename(scratch).startsWith('fieldnote-test-')) {
        await rm(scratch, { recursive: true, force: true, maxRetries: 3 });
      }
    }
  });

  process.chdir(scratch);
  process.env.SESSION_SECRET = randomUUID() + randomUUID();
  delete process.env.SMTP_HOST;
  const [{ createApp }, { Organization }, { Event }, { Registration }] = await Promise.all([
    import('../app.js'),
    import('../models/organization.model.js'),
    import('../models/event.model.js'),
    import('../models/registration.model.js'),
  ]);
  await mongoose.connect(mongoUri, { dbName: database, serverSelectionTimeoutMS: 6000 });
  await Promise.all([Organization.init(), Event.init(), Registration.init()]);
  server = createApp().listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}/api`;

  async function request(url, { method = 'GET', cookie, body, status } = {}) {
    const headers = {};
    if (cookie) headers.cookie = cookie;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const response = await fetch(base + url, { method, headers, body: JSON.stringify(body) });
    const text = await response.text();
    if (status !== undefined) assert.equal(response.status, status, `${method} ${url}: ${text}`);
    const data = response.headers.get('Content-Type')?.includes('application/json') ? JSON.parse(text) : text;
    return { data, response };
  }

  async function organizer(email) {
    const { response } = await request('/auth/signup', {
      method: 'POST', status: 201,
      body: { name: 'Organizer', email, phone: '+15550100101', password: 'registration-flow-password' },
    });
    return response.headers.get('set-cookie').split(';')[0];
  }

  await request('/missing', { status: 404 });
  await request('/events', { status: 401 });
  const cookie = await organizer('owner@example.test');
  const outsider = await organizer('other@example.test');
  const date = (offset) => new Date(Date.now() + offset).toISOString();
  const ticket = randomUUID();
  const meal = randomUUID();
  const eventPayload = {
    name: 'Registration Test', description: 'An API test event', category: 'Workshop',
    startsAt: date(3600000), endsAt: date(7200000), location: 'Community hall', mode: 'offline',
    organizer: 'Organizer', contact: 'owner@example.test', limit: 1,
    registrationStart: date(-60000), registrationEnd: date(3600000),
    page: { highlights: [], color: '#1a584a', background: '#f7f7f2', font: 'sans', layout: 'editorial', sections: [] },
    tickets: [{ id: ticket, name: 'General', quantity: 1 }],
    fields: [{ id: meal, label: 'Meal', type: 'select', required: true, options: ['Standard', 'Vegan'] }],
  };
  const { data: event } = await request('/events', { method: 'POST', cookie, body: eventPayload, status: 201 });
  const organizerPath = `/events/${event._id}`;
  const publicPath = `/public/events/${event.slug}`;
  const status = (action, expected = 200) => request(`${organizerPath}/status`, {
    method: 'PATCH', cookie, body: { action }, status: expected,
  });
  const attendee = { name: 'Robin [1]', email: 'robin@example.test', ticketId: ticket, answers: { [meal]: 'Vegan' } };
  const register = (body, expected) => request(`${publicPath}/registrations`, { method: 'POST', body, status: expected });

  await request(organizerPath, { cookie: outsider, status: 404 });
  await request(publicPath, { status: 404 });
  await status('publish');
  await status('close');
  const closed = await request(publicPath, { status: 200 });
  assert.equal(closed.data.availability.open, false);
  await register(attendee, 409);
  await status('reopen');
  const reopened = await request(publicPath, { status: 200 });
  assert.equal(reopened.data.availability.open, true);
  await register({ ...attendee, answers: {} }, 400);

  const results = await Promise.all([register(attendee), register({ ...attendee, email: 'second@example.test' })]);
  assert.deepEqual(results.map(({ response }) => response.status).sort(), [201, 409]);
  const confirmed = results.find(({ response }) => response.status === 201).data;
  assert.match(confirmed.code, /^FN-[0-9A-F]{18}$/);
  assert.equal(confirmed.emailStatus, 'preview');
  const { data: saved } = await request(organizerPath, { cookie, status: 200 });
  assert.equal(saved.registrationCount, 1);
  assert.equal(saved.tickets[0].booked, 1);

  const query = '?search=%5B1%5D';
  const list = await request(`${organizerPath}/participants${query}`, { cookie, status: 200 });
  assert.equal(list.data.total, 1);
  const csv = await request(`${organizerPath}/participants.csv${query}`, { cookie, status: 200 });
  assert.match(csv.data, /Robin \[1\]/);
  assert.match(csv.data, /Form: Meal/);
  assert.match(csv.data, /Vegan/);

  await status('unpublish');
  await request(publicPath, { status: 404 });
  await status('publish');
  await status('cancel');
  const cancelled = await request(publicPath, { status: 200 });
  assert.equal(cancelled.data.status, 'cancelled');
  assert.equal(cancelled.data.availability.open, false);
  await status('reopen', 409);
  await request(organizerPath, { method: 'DELETE', cookie, status: 204 });
  assert.equal(await Registration.countDocuments({ event: event._id }), 0);
  await request(publicPath, { status: 404 });
});
