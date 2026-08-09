import { z } from 'zod';

export const suppressionReasonSchema = z.enum([
  'UNSUBSCRIBED',
  'HARD_BOUNCE',
  'COMPLAINT',
  'MANUAL',
  'DOMAIN',
  'SYSTEM',
]);

export const querySuppressionsSchema = z.object({
  skip: z.coerce.number().int().min(0).optional().default(0),
  take: z.coerce.number().int().positive().max(100).optional().default(50),
  reason: suppressionReasonSchema.optional(),
  search: z.string().optional(),
});

export const createSuppressionSchema = z.object({
  email: z.string().email(),
  reason: suppressionReasonSchema,
  notes: z.string().optional(),
});

export const exportSuppressionsSchema = z.object({
  reason: suppressionReasonSchema.optional(),
  active: z.coerce.boolean().optional(),
  search: z.string().optional(),
});

export type QuerySuppressionsDto = z.infer<typeof querySuppressionsSchema>;
export type CreateSuppressionDto = z.infer<typeof createSuppressionSchema>;
export type ExportSuppressionsDto = z.infer<typeof exportSuppressionsSchema>;
