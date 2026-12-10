import mongoose from 'mongoose';

const { Schema, model } = mongoose;
const embedded = { _id: false };

const answerSchema = new Schema({
  fieldId: String, label: String, type: String, value: Schema.Types.Mixed,
}, embedded);
const registrationSchema = new Schema({
  code: { type: String, required: true, unique: true },
  event: { type: Schema.Types.ObjectId, ref: 'Event', required: true },
  organization: { type: Schema.Types.ObjectId, ref: 'Organization', required: true },
  ticketId: String,
  ticketName: String,
  name: String,
  email: String,
  phone: String,
  answers: [answerSchema],
}, { timestamps: true });
registrationSchema.index({ event: 1, createdAt: -1 });
registrationSchema.index({ event: 1, ticketId: 1, createdAt: -1 });
registrationSchema.index({ organization: 1, createdAt: -1 });

export const Registration = model('Registration', registrationSchema);
