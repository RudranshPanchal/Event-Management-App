import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import { Event } from '../models/event.model.js';
import { HttpError } from '../utils/http.js';

export async function findOwnedEvent(id, organization, session = null) {
  if (!mongoose.isObjectIdOrHexString(id)) throw new HttpError(404, 'Event not found.');
  const event = await Event.findOne({ _id: id, organization }).session(session);
  if (!event) throw new HttpError(404, 'Event not found.');
  return event;
}

function slugBase(name) {
  return name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70).replace(/-+$/g, '') || 'event';
}

export async function createEvent(data, organization) {
  const base = slugBase(data.name);
  for (let attempt = 0; attempt < 4; attempt++) {
    const slug = attempt === 0 ? base : `${base}-${randomBytes(3).toString('hex')}`;
    try {
      return await Event.create({ ...data, organization, slug });
    } catch (error) {
      if (error.code !== 11000 || attempt === 3) throw error;
    }
  }
}
