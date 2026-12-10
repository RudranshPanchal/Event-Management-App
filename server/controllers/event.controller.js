import mongoose from 'mongoose';
import { choiceTypes, fieldTypes, registrationLimits } from '../domain/event.js';
import { Event } from '../models/event.model.js';
import { Registration } from '../models/registration.model.js';
import { createEvent, findOwnedEvent } from '../services/event.service.js';
import { HttpError, parse } from '../utils/http.js';
import { eventActionSchema, eventSchema } from '../validators/event.validator.js';

export function getRegistrationOptions(req, res) {
  res.json({ choiceTypes, fieldTypes, limits: registrationLimits });
}

export async function getDashboard(req, res) {
  const organization = req.organization._id;
  const now = new Date();
  const list = Event.find({ organization }).select('name slug startsAt endsAt status category registrationCount limit');
  const [totalEvents, activeEvents, totalRegistrations, upcoming, past, recent] = await Promise.all([
    Event.countDocuments({ organization }),
    Event.countDocuments({ organization, status: 'published', endsAt: { $gt: now } }),
    Registration.countDocuments({ organization }),
    list.clone().where('endsAt').gt(now).sort({ startsAt: 1 }).limit(5),
    list.clone().where('endsAt').lte(now).sort({ startsAt: -1 }).limit(5),
    Registration.find({ organization }).select('name email code createdAt event ticketName')
      .sort({ createdAt: -1 }).limit(6).populate('event', 'name'),
  ]);
  res.json({ totalEvents, activeEvents, totalRegistrations, upcoming, past, recent });
}

export async function listEvents(req, res) {
  res.json(await Event.find({ organization: req.organization._id }).sort({ startsAt: -1 })
    .select('name slug startsAt endsAt status category registrationCount limit'));
}

export async function addEvent(req, res) {
  const event = await createEvent(parse(eventSchema, req.body), req.organization._id);
  res.status(201).json(event);
}

export async function getEvent(req, res) {
  res.json(await findOwnedEvent(req.params.id, req.organization._id));
}

export async function updateEvent(req, res) {
  const event = await findOwnedEvent(req.params.id, req.organization._id);
  if (event.status === 'cancelled') throw new HttpError(409, 'Cancelled events cannot be edited.');
  if (req.body?.revision !== event.revision) throw new HttpError(409, 'This event has changed. Reload the editor before saving.');
  const data = parse(eventSchema, req.body);
  if (data.limit < event.registrationCount) throw new HttpError(409, 'Event capacity is below the number of confirmed registrations.');
  const tickets = new Map(data.tickets.map((ticket) => [ticket.id, ticket]));
  for (const old of event.tickets) {
    const ticket = tickets.get(old.id);
    if (old.booked && (!ticket || ticket.quantity < old.booked)) {
      throw new HttpError(409, `${old.name} already has ${old.booked} registrations.`);
    }
    if (ticket) ticket.booked = old.booked;
  }
  event.set(data);
  event.revision++;
  await event.save();
  res.json(event);
}

export async function updateEventStatus(req, res) {
  const event = await findOwnedEvent(req.params.id, req.organization._id);
  const { action } = parse(eventActionSchema, req.body);
  if (event.status === 'cancelled') throw new HttpError(409, 'This event has already been cancelled.');
  if (action === 'publish') event.status = 'published';
  if (action === 'unpublish') event.status = 'draft';
  if (action === 'close') event.registrationClosed = true;
  if (action === 'reopen') event.registrationClosed = false;
  if (action === 'cancel') {
    event.publiclyCancelled = event.status === 'published';
    event.status = 'cancelled';
    event.registrationClosed = true;
  }
  await event.save();
  res.json(event);
}

export async function deleteEvent(req, res) {
  await mongoose.connection.transaction(async (session) => {
    const event = await findOwnedEvent(req.params.id, req.organization._id, session);
    await Event.deleteOne({ _id: event._id }, { session });
    await Registration.deleteMany({ event: event._id }, { session });
  });
  res.status(204).end();
}
