import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response, Request } from 'express';

/** Headers that must never appear in logs. */
const SENSITIVE_HEADERS = [
  'authorization',
  'cookie',
  'set-cookie',
  'x-api-key',
  'proxy-authorization',
];

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(GlobalExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    let status = HttpStatus.INTERNAL_SERVER_ERROR;
    let message =
      exception instanceof Error ? exception.message : 'Something went wrong.';

    // Log exception with redacted request context — never expose raw secrets
    this.logger.error(
      `[${request.method}] ${request.url} → ${status}`,
      exception instanceof Error ? exception.stack : String(exception),
      this.buildSafeContext(request),
    );

    if (exception instanceof HttpException) {
      status = exception.getStatus();
      const exceptionResponse = exception.getResponse();

      if (typeof exceptionResponse === 'string') {
        message = exceptionResponse;
      } else if (
        typeof exceptionResponse === 'object' &&
        exceptionResponse !== null
      ) {
        message =
          ((exceptionResponse as Record<string, unknown>).message as string) ||
          exception.message;
      }
    }

    response.status(status).json({
      success: false,
      message: Array.isArray(message) ? message[0] : message,
    });
  }

  /** Build a safe request context object with sensitive headers redacted. */
  private buildSafeContext(request: Request): string {
    const safeHeaders: Record<string, string | string[] | undefined> = {};
    if (request.headers) {
      for (const [key, value] of Object.entries(request.headers)) {
        if (SENSITIVE_HEADERS.includes(key.toLowerCase())) {
          safeHeaders[key] = '[REDACTED]';
        } else {
          safeHeaders[key] = value as string;
        }
      }
    }

    return JSON.stringify({
      method: request.method,
      url: request.url,
      headers: safeHeaders,
      ip: request.ip,
    });
  }
}

