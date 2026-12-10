import mongoose from 'mongoose';

const { Schema, model } = mongoose;

const organizationSchema = new Schema({
  name: String,
  email: { type: String, required: true, unique: true },
  phone: String,
  passwordHash: { type: String, select: false },
  logo: String,
  description: String,
}, { timestamps: true });

export const Organization = model('Organization', organizationSchema);
