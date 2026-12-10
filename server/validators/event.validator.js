import { z } from 'zod';
import { choiceTypes, fieldTypes, fonts, layouts, registrationLimits, sectionTypes } from '../domain/event.js';
import { image, optionalText, text } from './fields.js';

const id = z.uuid();
const dateTime = z.iso.datetime({ offset: true });
const color = z.string().regex(/^#[\da-f]{6}$/i, 'Choose a valid color.');

const sectionSchema = z.object({
  id,
  type: z.enum(Object.keys(sectionTypes)),
  title: text(120),
  body: optionalText(5000),
  image,
});
const fieldSchema = z.object({
  id,
  label: text(100),
  type: z.enum(Object.keys(fieldTypes)),
  required: z.boolean(),
  options: z.array(text(100)).max(registrationLimits.choices).default([]),
}).refine(
  ({ type, options }) => !choiceTypes.includes(type) || (options.length >= 2 && new Set(options).size === options.length),
  { path: ['options'], message: 'Provide at least two distinct options.' },
);
const ticketSchema = z.object({ id, name: text(100), quantity: z.number().int().min(1).max(1000000) });
const uniqueIds = (items) => new Set(items.map((item) => item.id)).size === items.length;

export const eventSchema = z.object({
  name: text(120),
  description: text(2500),
  category: text(80),
  startsAt: dateTime,
  endsAt: dateTime,
  location: text(500),
  mode: z.enum(['offline', 'online']),
  organizer: text(120),
  contact: text(250),
  banner: image,
  logo: image,
  page: z.object({
    heading: optionalText(120),
    intro: optionalText(2500),
    highlights: z.array(text(150)).max(12),
    color,
    background: color,
    font: z.enum(Object.keys(fonts)),
    layout: z.enum(Object.keys(layouts)),
    banner: image,
    sections: z.array(sectionSchema).max(24).refine(uniqueIds, 'Section IDs must be unique.'),
  }),
  fields: z.array(fieldSchema).max(registrationLimits.questions).refine(uniqueIds, 'Field IDs must be unique.'),
  tickets: z.array(ticketSchema).min(1).max(registrationLimits.ticketCategories).refine(uniqueIds, 'Ticket IDs must be unique.'),
  limit: z.number().int().min(1).max(1000000),
  registrationStart: dateTime,
  registrationEnd: dateTime,
}).superRefine((event, ctx) => {
  function issue(path, message) {
    ctx.addIssue({ code: 'custom', path: [path], message });
  }
  if (Date.parse(event.endsAt) <= Date.parse(event.startsAt)) issue('endsAt', 'Event end must be after its start.');
  if (Date.parse(event.registrationEnd) <= Date.parse(event.registrationStart)) {
    issue('registrationEnd', 'Registration end must be after its start.');
  }
  if (Date.parse(event.registrationEnd) > Date.parse(event.endsAt)) {
    issue('registrationEnd', 'Registration must end by the event end time.');
  }
  if (new Set(event.tickets.map(({ name }) => name.toLowerCase())).size !== event.tickets.length) {
    issue('tickets', 'Ticket category names must be unique.');
  }
});

export const eventActionSchema = z.object({ action: z.enum(['publish', 'unpublish', 'close', 'reopen', 'cancel']) });
