import { z } from "zod";

export const sendTransactionalEmailSchema = z.object({
  from: z.string().email("Invalid from address"),
  to: z.string().email("Invalid to address"),
  subject: z.string().min(1).max(255, "Subject is too long"),
  html: z.string().min(1, "HTML content is required"),
  replyTo: z.string().email("Invalid reply-to address").optional(),
  previewText: z.string().max(255, "Preview text is too long").optional(),
  trackOpens: z.boolean().optional(),
  trackClicks: z.boolean().optional(),
});

export type SendTransactionalEmailDto = z.infer<
  typeof sendTransactionalEmailSchema
>;
