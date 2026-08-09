import type {
  CreateApiKeyDto,
  RotateApiKeyDto,
  QueryApiKeysDto,
  ApiKeyScope,
} from '@repo/validation';

export type {
  CreateApiKeyDto,
  RotateApiKeyDto,
  QueryApiKeysDto,
  ApiKeyScope,
};

export interface ApiKeyCreatedResponse {
  id: string;
  name: string;
  keyPrefix: string;
  secretKey: string; // Shown ONLY ONCE upon creation
  scopes: string[];
  expiresAt: Date | null;
  createdAt: Date;
}
