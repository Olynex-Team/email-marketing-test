import { SetMetadata } from '@nestjs/common';
import { ApiKeyScope } from '@repo/validation';

export const REQUIRE_SCOPES_KEY = 'require_scopes';

/**
 * Decorator specifying one or more scopes required to access a Public API endpoint.
 * All specified scopes must be granted on the API key.
 *
 * @example
 * \@RequireScopes('contacts:read')
 * \@RequireScopes('contacts:write', 'lists:write')
 */
export const RequireScopes = (...scopes: ApiKeyScope[]) =>
  SetMetadata(REQUIRE_SCOPES_KEY, scopes);
