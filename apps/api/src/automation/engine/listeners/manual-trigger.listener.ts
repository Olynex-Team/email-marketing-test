import { Injectable } from '@nestjs/common';

export interface ManualTriggerEvent {
  accountId: string;
  contactId: string;
  workflowId: string;
  metadata?: Record<string, any>;
}

@Injectable()
export class ManualTriggerListener {
  /**
   * Generates a deterministic idempotency key for manual trigger
   */
  generateIdempotencyKey(
    workflowId: string,
    contactId: string,
    timestamp: number,
  ): string {
    return `manual_${workflowId}_${contactId}_${timestamp}`;
  }
}
