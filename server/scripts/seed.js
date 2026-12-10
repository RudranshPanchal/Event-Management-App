import { randomBytes, randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import { Event } from '../models/event.model.js';
import { Organization } from '../models/organization.model.js';
import { hashPassword } from '../services/password.service.js';
import { eventSchema } from '../validators/event.validator.js';

const mongoUri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27018/fieldnote?replicaSet=rs0';
const target = new URL(mongoUri);
if (process.env.NODE_ENV === 'production' || target.protocol !== 'mongodb:' ||
    !['127.0.0.1', 'localhost', '[::1]'].includes(target.hostname)) {
  throw new Error('Demo seeding requires a local MongoDB connection in a development environment.');
}

const email = 'fieldnote-demo@example.test';
const slug = 'fieldnote-demo-workshop';
const day = 24 * 60 * 60 * 1000;

await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 6000 });
try {
  await Promise.all([Organization.init(), Event.init()]);
  let organization = await Organization.findOne({ email });
  if (!organization) {
    const password = randomBytes(18).toString('base64url');
    try {
      organization = await Organization.create({
        email, name: 'Fieldnote Demo', phone: '+15550100101', passwordHash: await hashPassword(password),
      });
      console.log(`Demo organizer email: ${email}\nDemo organizer password: ${password}`);
    } catch (error) {
      if (error.code !== 11000) throw error;
      organization = await Organization.findOne({ email });
      if (!organization) throw error;
    }
  }

  const now = Date.now();
  const date = (offset) => new Date(now + offset).toISOString();
  const event = eventSchema.parse({
    name: 'Community Planning Workshop',
    description: 'A hands-on workshop for planning your first local event.',
    category: 'Workshop',
    startsAt: date(7 * day),
    endsAt: date(7 * day + 2 * 60 * 60 * 1000),
    location: 'Community hall',
    mode: 'offline',
    organizer: organization.name,
    contact: email,
    page: { highlights: [], color: '#1a584a', background: '#f7f7f2', font: 'sans', layout: 'editorial', sections: [] },
    fields: [{
      id: randomUUID(), label: 'Experience level', type: 'select', required: true,
      options: ['First event', 'Organized events before'],
    }],
    tickets: [
      { id: randomUUID(), name: 'General admission', quantity: 24 },
      { id: randomUUID(), name: 'Volunteer', quantity: 6 },
    ],
    limit: 30,
    registrationStart: date(-day),
    registrationEnd: date(6 * day),
  });

  const filter = { organization: organization._id, slug };
  try {
    const createdAt = new Date(now);
    await Event.updateOne(filter, {
      $setOnInsert: { ...event, status: 'published', createdAt, updatedAt: createdAt },
    }, { upsert: true, timestamps: false });
  } catch (error) {
    if (error.code !== 11000 || !await Event.exists(filter)) throw error;
  }
  console.log(`Demo event: /e/${slug}`);
} finally {
  await mongoose.disconnect();
}
