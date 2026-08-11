import { z } from "zod";

export const webhookEventSchema = z.enum([
  "transactional.email.sent",
  "transactional.email.delivered",
  "transactional.email.bounced",
  "transactional.email.complained",
]);

export type WebhookEvent = z.infer<typeof webhookEventSchema>;

const urlSchema = z
  .string()
  .url()
  .superRefine((val, ctx) => {
    try {
      const parsed = new URL(val);

      if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "URL must use http or https protocol",
        });
        return;
      }

      if (parsed.username || parsed.password) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "URL must not contain credentials",
        });
      }

      if (parsed.port && parsed.port !== "80" && parsed.port !== "443") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "URL must use standard ports (80 or 443)",
        });
      }
    } catch (err) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Invalid URL format",
      });
    }
  });

export const createWebhookSchema = z.object({
  name: z.string().min(1).max(255).trim(),
  url: urlSchema,
  events: z.array(webhookEventSchema).min(1),
  enabled: z.boolean().default(true).optional(),
});

export type CreateWebhookInput = z.infer<typeof createWebhookSchema>;

export const updateWebhookSchema = z.object({
  name: z.string().min(1).max(255).trim().optional(),
  url: urlSchema.optional(),
  events: z.array(webhookEventSchema).min(1).optional(),
  enabled: z.boolean().optional(),
});

export type UpdateWebhookInput = z.infer<typeof updateWebhookSchema>;
