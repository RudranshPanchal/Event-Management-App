import { z } from 'zod';
import { email, phone, text } from './fields.js';

export const registrationSchema = z.object({
  name: text(120),
  email: z.string().trim().toLowerCase().pipe(email),
  phone: z.union([phone, z.literal('')]).default(''),
  ticketId: z.uuid(),
  answers: z.record(z.string(), z.unknown()),
});

export function validateAnswers(fields, input) {
  const schemas = {
    text: text(300),
    textarea: text(5000),
    email: z.string().trim().pipe(email),
    phone,
    number: z.number().finite(),
    date: z.iso.date(),
  };
  const answers = [];
  const errors = {};
  for (const field of fields) {
    const value = input[field.id];
    const empty = value == null || (typeof value === 'string' && !value.trim()) ||
      (Array.isArray(value) && !value.length);
    if (empty) {
      if (field.required) errors[field.id] = `${field.label} is required.`;
      continue;
    }
    const choice = z.string().refine((option) => field.options.includes(option), 'Choose an available option.');
    let schema = schemas[field.type] ?? choice;
    if (field.type === 'checkbox') {
      schema = z.array(choice).max(field.options.length).refine((items) => new Set(items).size === items.length);
    }
    const result = schema.safeParse(value);
    if (!result.success) errors[field.id] = `Enter a valid value for ${field.label}.`;
    else answers.push({ fieldId: field.id, label: field.label, type: field.type, value: result.data });
  }
  return { answers, errors };
}
