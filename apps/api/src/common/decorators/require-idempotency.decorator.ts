import { SetMetadata } from '@nestjs/common';

export const REQUIRE_IDEMPOTENCY_KEY = 'require_idempotency';

/**
 * Decorator indicating that an endpoint strictly requires an Idempotency-Key header.
 */
export const RequireIdempotency = () =>
  SetMetadata(REQUIRE_IDEMPOTENCY_KEY, true);
