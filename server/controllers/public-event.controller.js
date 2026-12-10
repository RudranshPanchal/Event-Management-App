import { registrationAvailability } from '../../shared/event.js';
import { Event } from '../models/event.model.js';
import { sendConfirmation } from '../services/mail.service.js';
import { createRegistration } from '../services/registration.service.js';
import { HttpError, parse } from '../utils/http.js';
import { registrationSchema } from '../validators/registration.validator.js';

function visitorEvent(event) {
  const { slug, name, description, category, startsAt, endsAt, location, mode, organizer, contact,
    banner, logo, page, fields, tickets, status, registrationStart, registrationEnd } = event;
  const availability = registrationAvailability(event);
  return {
    slug, name, description, category, startsAt, endsAt, location, mode, organizer, contact,
    banner, logo, page, fields, status, registrationStart, registrationEnd, availability,
    tickets: tickets.map(({ id, name: title, quantity, booked }) => ({
      id, name: title, remaining: Math.min(availability.remaining, Math.max(0, quantity - booked)),
    })),
  };
}

export async function getPublicEvent(req, res) {
  const event = await Event.findOne({
    slug: req.params.slug,
    $or: [{ status: 'published' }, { status: 'cancelled', publiclyCancelled: true }],
  });
  if (!event) throw new HttpError(404, 'This event page is unavailable.');
  res.json(visitorEvent(event));
}

export async function registerAttendee(req, res) {
  const input = parse(registrationSchema, req.body);
  const { registration, event } = await createRegistration(req.params.slug, input);

  let emailStatus = 'failed';
  try {
    emailStatus = await sendConfirmation(registration, event);
  } catch {
    console.error(`Confirmation email failed for ${registration.code}.`);
  }
  res.status(201).json({ code: registration.code, eventName: event.name, ticketName: registration.ticketName, emailStatus });
}
