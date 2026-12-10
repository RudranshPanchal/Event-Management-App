import { z } from 'zod';
import { email, image, optionalText, phone, text } from './fields.js';

export const signupSchema = z.object({
  name: text(100),
  email: z.string().trim().toLowerCase().pipe(email),
  phone,
  password: z.string().min(8).max(128),
  logo: image,
  description: optionalText(1200),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().pipe(email),
  password: z.string().min(1).max(128),
});
