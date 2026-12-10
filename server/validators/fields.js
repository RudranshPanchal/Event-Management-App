import { z } from 'zod';

export const text = (max) => z.string().trim().min(1).max(max);
export const optionalText = (max) => z.string().trim().max(max).default('');
export const image = z.string().regex(/^(?:\/uploads\/[a-f\d-]{36}\.(?:jpg|png|webp))?$/, 'Upload a supported image.').default('');
export const email = z.email('Enter a valid email address.').max(254);
export const phone = z.string().trim().regex(/^\+?[\d ().-]{7,25}$/, 'Enter a valid phone number.')
  .refine((value) => (value.match(/\d/g) ?? []).length >= 7 && (value.match(/\d/g) ?? []).length <= 15, 'Enter 7 to 15 phone digits.');
