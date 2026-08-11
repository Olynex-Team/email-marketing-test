export type EmailProviderType = 'AWS_SES' | 'SMTP';

export type EmailProviderStatus = 'ACTIVE' | 'DISABLED' | 'ERROR';

export interface EmailProviderT {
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

export interface EmailProvidersResponseT {
  items: EmailProviderT[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface TestConnectionResultT {
  success: boolean;
  message: string;
  latencyMs?: number;
  error?: string;
}
