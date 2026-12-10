import mongoose from 'mongoose';

const { Schema, model } = mongoose;
const embedded = { _id: false };

const sectionSchema = new Schema({
  id: String, type: String, title: String, body: String, image: String,
}, embedded);
const fieldSchema = new Schema({
  id: String, label: String, type: String, required: Boolean, options: [String],
}, embedded);
const ticketSchema = new Schema({
  id: String, name: String, quantity: Number, booked: { type: Number, default: 0 },
}, embedded);

const eventSchema = new Schema({
  organization: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
  slug: { type: String, required: true, unique: true },
  name: String,
  description: String,
  category: String,
  startsAt: Date,
  endsAt: Date,
  location: String,
  mode: String,
  organizer: String,
  contact: String,
  banner: String,
  logo: String,
  page: {
    heading: String, intro: String, highlights: [String], color: String,
    background: String, font: String, layout: String, banner: String, sections: [sectionSchema],
  },
  fields: [fieldSchema],
  tickets: [ticketSchema],
  limit: Number,
  registrationStart: Date,
  registrationEnd: Date,
  registrationClosed: { type: Boolean, default: false },
  publiclyCancelled: { type: Boolean, default: false },
  revision: { type: Number, default: 0 },
  status: { type: String, enum: ['draft', 'published', 'cancelled'], default: 'draft' },
  registrationCount: { type: Number, default: 0 },
}, { timestamps: true, optimisticConcurrency: true });
eventSchema.index({ organization: 1, startsAt: 1 });

export const Event = model('Event', eventSchema);
