export type EmailProviderType = 'AWS_SES' | 'SMTP';

export type EmailProviderStatus = 'ACTIVE' | 'DISABLED' | 'ERROR';

export interface EmailProvider {
  id: string;
  accountId: string;
  name: string;
  type: EmailProviderType;
  status: EmailProviderStatus;
  isDefault: boolean;
  credentials: Record<string, unknown>;
  verifiedAt: string | null;
  lastTestedAt: string | null;
  lastError: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EmailProvidersResponse {
  items: EmailProvider[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface TestConnectionResult {
  success: boolean;
  message: string;
  latencyMs?: number;
  error?: string;
}
