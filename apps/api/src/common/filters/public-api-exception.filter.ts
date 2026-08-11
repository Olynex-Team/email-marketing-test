import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class PublicApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(PublicApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let errorCode = 'INTERNAL_ERROR';
    let message = 'An unexpected internal error occurred';
    let details: any = undefined;

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'object' && exceptionResponse !== null) {
        const resp = exceptionResponse as any;

        // Check if error is already in { error: { code, message, details } } format
        if (resp.error && typeof resp.error === 'object') {
          errorCode = resp.error.code || this.mapStatusToErrorCode(status);
          message = resp.error.message || exception.message;
          details = resp.error.details;
        } else if (resp.errors || resp.message) {
          // Standard NestJS / Zod error format
          errorCode = this.mapStatusToErrorCode(status);
          message = Array.isArray(resp.message)
            ? resp.message.join(', ')
            : resp.message || exception.message;
          details =
            resp.errors ||
            (Array.isArray(resp.message) ? resp.message : undefined);
        }
      } else if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
        errorCode = this.mapStatusToErrorCode(status);
      }
    } else if (exception instanceof Error) {
      this.logger.error(
        `Unhandled error in Public API: ${exception.message}`,
        exception.stack,
      );
      message = exception.message;
    }

    const payload: { error: { code: string; message: string; details?: any } } =
      {
        error: {
          code: errorCode,
          message,
          ...(details !== undefined ? { details } : {}),
        },
      };

    response.status(status).json(payload);
  }

  private mapStatusToErrorCode(status: number): string {
    switch (status) {
      case HttpStatus.BAD_REQUEST:
        return 'VALIDATION_ERROR';
      case HttpStatus.UNAUTHORIZED:
        return 'UNAUTHORIZED';
      case HttpStatus.FORBIDDEN:
        return 'FORBIDDEN';
      case HttpStatus.NOT_FOUND:
        return 'NOT_FOUND';
      case HttpStatus.CONFLICT:
        return 'CONFLICT';
      case HttpStatus.TOO_MANY_REQUESTS:
        return 'RATE_LIMIT_EXCEEDED';
      case HttpStatus.UNPROCESSABLE_ENTITY:
        return 'UNPROCESSABLE_ENTITY';
      default:
        return 'INTERNAL_ERROR';
    }
  }
}
