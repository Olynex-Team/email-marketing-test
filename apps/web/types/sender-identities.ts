import type { EmailProviderType } from './email-providers';

export type SenderIdentityStatus =
  | 'PENDING'
  | 'VERIFIED'
  | 'FAILED'
  | 'DISABLED';

export interface SenderIdentityT {
  id: string;
  accountId: string;
  providerId: string;
  name: string;
  email: string;
  replyTo: string | null;
  isDefault: boolean;
  status: SenderIdentityStatus;
  verifiedAt: string | null;
  lastVerificationAttempt: string | null;
  lastError: string | null;
  createdAt: string;
  updatedAt: string;
  provider: {
    id: string;
    name: string;
    type: EmailProviderType;
    status: string;
  };
}

export interface SenderIdentitiesResponseT {
  items: SenderIdentityT[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface VerifySenderResultT {
  sender: SenderIdentityT;
  result: {
    success: boolean;
    status: SenderIdentityStatus;
    message?: string;
    error?: string;
  };
}
