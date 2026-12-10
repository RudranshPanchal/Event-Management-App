import { z } from 'zod';

export const participantFilterSchema = z.object({
  search: z.string().trim().max(120).default(''),
  ticket: z.union([z.uuid(), z.literal('')]).default(''),
  from: z.union([z.iso.date(), z.literal('')]).default(''),
  to: z.union([z.iso.date(), z.literal('')]).default(''),
  page: z.coerce.number().int().min(1).max(100000).default(1),
}).refine(({ from, to }) => !from || !to || from <= to, 'The end date must be on or after the start date.');
