export const OUTBOUND_WEBHOOK_QUEUE_NAME = 'outbound-webhook';
export const OUTBOUND_WEBHOOK_DLQ_NAME = 'outbound-webhook-dlq';

export enum OutboundWebhookJobActions {
  SEND_WEBHOOK = 'webhook-send-outbound',
}

export interface OutboundWebhookPayload {
  endpointId: string;
  eventId: string;
  eventType: string;
  payload: unknown;
}
