import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { test } from 'node:test';
import { registrationAvailability } from '../domain/event.js';
import { validateAnswers } from '../validators/registration.validator.js';

test('registration respects its time window, manual closure, and remaining capacity', () => {
  const start = new Date('2030-06-01T12:00:00Z');
  const end = new Date('2030-06-01T13:00:00Z');
  const event = {
    status: 'published',
    registrationStart: start,
    registrationEnd: end,
    registrationClosed: false,
    limit: 2,
    registrationCount: 1,
    tickets: [{ quantity: 2, booked: 1 }],
  };
  assert.equal(registrationAvailability(event, new Date(start.getTime() - 1)).open, false);
  assert.deepEqual(registrationAvailability(event, start), {
    open: true, message: 'Registration is open.', remaining: 1,
  });
  assert.equal(registrationAvailability(event, end).open, false);
  assert.equal(registrationAvailability({ ...event, registrationClosed: true }, start).open, false);
  assert.equal(registrationAvailability({ ...event, status: 'cancelled' }, start).open, false);
  assert.equal(registrationAvailability({ ...event, tickets: [{ quantity: 1, booked: 1 }] }, start).open, false);
  assert.equal(registrationAvailability({ ...event, registrationCount: 2 }, start).remaining, 0);
});

test('custom answers enforce required fields and configured choices', () => {
  const meal = { id: randomUUID(), label: 'Meal', type: 'select', required: true, options: ['Standard', 'Vegan'] };
  const days = { id: randomUUID(), label: 'Days', type: 'checkbox', required: true, options: ['Monday', 'Tuesday'] };
  const fields = [meal, days];
  assert.ok(validateAnswers(fields, {}).errors[meal.id]);
  assert.ok(validateAnswers(fields, { [meal.id]: 'Other', [days.id]: ['Monday'] }).errors[meal.id]);
  assert.ok(validateAnswers(fields, { [meal.id]: 'Vegan', [days.id]: ['Monday', 'Monday'] }).errors[days.id]);
  const { answers, errors } = validateAnswers(fields, { [meal.id]: 'Vegan', [days.id]: ['Tuesday'] });
  assert.deepEqual(errors, {});
  assert.deepEqual(answers.map(({ label, value }) => [label, value]), [['Meal', 'Vegan'], ['Days', ['Tuesday']]]);
});
