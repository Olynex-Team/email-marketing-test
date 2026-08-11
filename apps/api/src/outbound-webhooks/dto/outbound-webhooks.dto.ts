import {
  CreateWebhookInput,
  UpdateWebhookInput,
  WebhookEvent,
} from '@repo/validation';

export class CreateOutboundWebhookDto implements CreateWebhookInput {
  name!: string;
  url!: string;
  events!: WebhookEvent[];
  enabled?: boolean;
}

export class UpdateOutboundWebhookDto implements UpdateWebhookInput {
  name?: string;
  url?: string;
  events?: WebhookEvent[];
  enabled?: boolean;
}
