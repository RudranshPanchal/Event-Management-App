import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { registrationAvailability } from '../../shared/event.js';
import { Event } from '../models/event.model.js';
import { Registration } from '../models/registration.model.js';
import { HttpError } from '../utils/http.js';
import { validateAnswers } from '../validators/registration.validator.js';

export async function createRegistration(slug, { ticketId, answers: input, ...identity }) {
  let registration;
  let event;
  await mongoose.connection.transaction(async (session) => {
    event = await Event.findOne({ slug: slug, status: 'published' }).session(session);
    if (!event) throw new HttpError(404, 'This event is unavailable for registration.');
    const availability = registrationAvailability(event);
    if (!availability.open) throw new HttpError(409, availability.message);
    const ticket = event.tickets.find(({ id }) => id === ticketId);
    if (!ticket || ticket.booked >= ticket.quantity) throw new HttpError(409, 'This ticket category is unavailable. Refresh and choose another.');
    const { answers, errors } = validateAnswers(event.fields, input);
    if (Object.keys(errors).length) throw new HttpError(400, 'Please check your answers.', errors);
    ticket.booked++;
    event.registrationCount++;
    await event.save({ session });
    [registration] = await Registration.create([{
      ...identity, answers, ticketId, ticketName: ticket.name,
      organization: event.organization, event: event._id,
      code: `FN-${randomBytes(9).toString('hex').toUpperCase()}`,
    }], { session });
  });
  return { registration, event };
}
