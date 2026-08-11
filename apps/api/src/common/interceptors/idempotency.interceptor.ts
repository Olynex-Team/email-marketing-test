import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  ConflictException,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable, of, from } from 'rxjs';
import { switchMap, tap, catchError } from 'rxjs/operators';
import { prisma } from '@repo/database';
import * as crypto from 'crypto';
import { REQUIRE_IDEMPOTENCY_KEY } from '../decorators/require-idempotency.decorator';

@Injectable()
export class IdempotencyInterceptor implements NestInterceptor {
  private readonly logger = new Logger(IdempotencyInterceptor.name);

  constructor(private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const http = context.switchToHttp();
    const request = http.getRequest();
    const response = http.getResponse();

    const requiresIdempotency = this.reflector.getAllAndOverride<boolean>(
      REQUIRE_IDEMPOTENCY_KEY,
      [context.getHandler(), context.getClass()],
    );

    const idempotencyHeader =
      request.headers['idempotency-key'] ||
      request.headers['x-idempotency-key'];

    if (!idempotencyHeader) {
      if (requiresIdempotency) {
        throw new BadRequestException({
          error: {
            code: 'MISSING_IDEMPOTENCY_KEY',
            message:
              'An Idempotency-Key header is strictly required for this operation',
          },
        });
      }
      return next.handle();
    }

    const idempotencyKey = String(idempotencyHeader).trim();
    if (idempotencyKey.length === 0 || idempotencyKey.length > 128) {
      throw new BadRequestException({
        error: {
          code: 'INVALID_IDEMPOTENCY_KEY',
          message: 'Idempotency-Key must be between 1 and 128 characters',
        },
      });
    }

    const accountId = request.accountId || request.apiKey?.accountId;
    if (!accountId) {
      return next.handle();
    }

    // Compute deterministic SHA-256 hash of payload
    const requestHash = crypto
      .createHash('sha256')
      .update(JSON.stringify(request.body || {}))
      .digest('hex');

    return from(
      this.handleIdempotencyPrecheck(
        accountId,
        idempotencyKey,
        request,
        requestHash,
      ),
    ).pipe(
      switchMap((cachedResult) => {
        if (cachedResult) {
          response.setHeader('Idempotency-Replayed', 'true');
          return of(cachedResult.responseBody);
        }

        // Execute request handler and record result on completion
        return next.handle().pipe(
          tap((result) => {
            prisma.apiIdempotencyRecord
              .update({
                where: {
                  account_idempotency_unique: { accountId, idempotencyKey },
                },
                data: {
                  status: 'COMPLETED',
                  statusCode: response.statusCode || 200,
                  responseBody: result as any,
                },
              })
              .catch((err) => {
                this.logger.error(
                  `Failed to complete idempotency record: ${err.message}`,
                );
              });
          }),
          catchError((error) => {
            if (error.preserveIdempotency) {
              // The request failed AFTER side effects were committed.
              // Update the record to COMPLETED so retries get the same deterministic error,
              // rather than deleting it and allowing a duplicate side effect.
              prisma.apiIdempotencyRecord
                .update({
                  where: {
                    account_idempotency_unique: { accountId, idempotencyKey },
                  },
                  data: {
                    status: 'COMPLETED',
                    statusCode: error.getStatus ? error.getStatus() : 500,
                    responseBody: {
                      error: error.message || 'Internal Server Error',
                    },
                  },
                })
                .catch((err) => {
                  this.logger.error(`Failed to preserve idempotency record: ${err.message}`);
                });
            } else {
              // Delete pending record on standard validation/handler failure to allow clean retries
              prisma.apiIdempotencyRecord
                .delete({
                  where: {
                    account_idempotency_unique: { accountId, idempotencyKey },
                  },
                })
                .catch(() => {});
            }

            throw error;
          }),
        );
      }),
    );
  }

  private async handleIdempotencyPrecheck(
    accountId: string,
    idempotencyKey: string,
    request: any,
    requestHash: string,
  ): Promise<{ responseBody: any } | null> {
    const existing = await prisma.apiIdempotencyRecord.findUnique({
      where: {
        account_idempotency_unique: { accountId, idempotencyKey },
      },
    });

    if (existing) {
      if (existing.requestHash !== requestHash) {
        throw new ConflictException({
          error: {
            code: 'IDEMPOTENCY_CONFLICT',
            message:
              'Idempotency key was previously used with different request parameters',
          },
        });
      }

      if (existing.status === 'COMPLETED') {
        return { responseBody: existing.responseBody };
      }

      // If status is PENDING, wait briefly for concurrent in-flight request to resolve
      let attempts = 0;
      while (attempts < 6) {
        await new Promise((resolve) => setTimeout(resolve, 500));
        const updated = await prisma.apiIdempotencyRecord.findUnique({
          where: { account_idempotency_unique: { accountId, idempotencyKey } },
        });

        if (updated && updated.status === 'COMPLETED') {
          return { responseBody: updated.responseBody };
        }
        attempts++;
      }

      throw new ConflictException({
        error: {
          code: 'CONCURRENT_REQUEST',
          message:
            'A concurrent request with the same Idempotency-Key is currently being processed',
        },
      });
    }

    // Try to create pending record with race condition safety
    try {
      await prisma.apiIdempotencyRecord.create({
        data: {
          accountId,
          idempotencyKey,
          endpoint: request.path || '',
          method: request.method || 'POST',
          requestHash,
          statusCode: 200,
          responseBody: {},
          status: 'PENDING',
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24-hour retention TTL
        },
      });
      return null;
    } catch (err: any) {
      // Catch duplicate key race condition (Prisma code P2002)
      if (err.code === 'P2002') {
        const concurrentRecord = await prisma.apiIdempotencyRecord.findUnique({
          where: {
            account_idempotency_unique: { accountId, idempotencyKey },
          },
        });

        if (concurrentRecord) {
          if (concurrentRecord.requestHash !== requestHash) {
            throw new ConflictException({
              error: {
                code: 'IDEMPOTENCY_CONFLICT',
                message:
                  'Idempotency key was previously used with different request parameters',
              },
            });
          }
          if (concurrentRecord.status === 'COMPLETED') {
            return { responseBody: concurrentRecord.responseBody };
          }
        }
      }
      return null;
    }
  }
}
