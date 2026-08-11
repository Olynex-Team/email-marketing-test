import { Injectable, Logger } from "@nestjs/common";

export interface ContactTriggerEvent {
  accountId: string;
  contactId: string;
  type:
    | "CONTACT_ADDED"
    | "TAG_ADDED"
    | "TAG_REMOVED"
    | "LIST_JOINED"
    | "LIST_LEFT";
  tagId?: string;
  listId?: string;
  metadata?: Record<string, any>;
}

@Injectable()
export class ContactTriggerListener {
  private readonly logger = new Logger(ContactTriggerListener.name);

  /**
   * Evaluates whether an active workflow's trigger node matches the contact event
   */
  matches(
    triggerNodeConfig: Record<string, any>,
    triggerSubType: string,
    event: ContactTriggerEvent,
  ): boolean {
    if (triggerSubType !== event.type) {
      return false;
    }

    if (event.type === "TAG_ADDED" || event.type === "TAG_REMOVED") {
      if (triggerNodeConfig.tagId && triggerNodeConfig.tagId !== event.tagId) {
        return false;
      }
    }

    if (event.type === "LIST_JOINED" || event.type === "LIST_LEFT") {
      if (
        triggerNodeConfig.listId &&
        triggerNodeConfig.listId !== event.listId
      ) {
        return false;
      }
    }

    return true;
  }
}
