export interface SuppressionEngine {
  /**
   * Evaluates a batch of emails and returns a Set of emails that are currently suppressed.
   *
   * @param accountId - The isolated account context.
   * @param emails - An array of email addresses to evaluate.
   * @returns A Set of emails that are NOT eligible for delivery.
   */
  getSuppressedEmails(
    accountId: string,
    emails: string[],
  ): Promise<Set<string>>;

  /**
   * Adds a permanent suppression for an email address.
   */
  addSuppression(
    accountId: string,
    email: string,
    reason: string,
    source: string,
    contactId?: string | null,
  ): Promise<void>;
}
