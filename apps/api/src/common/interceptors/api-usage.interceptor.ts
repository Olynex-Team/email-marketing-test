import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { ApiKeysService } from '../../api-keys/api-keys.service';

@Injectable()
export class ApiUsageInterceptor implements NestInterceptor {
  constructor(private readonly apiKeysService: ApiKeysService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const startTime = Date.now();
    const http = context.switchToHttp();
    const request = http.getRequest();
    const response = http.getResponse();

    return next.handle().pipe(
      tap({
        next: () => {
          this.logUsage(request, response.statusCode || 200, startTime);
        },
        error: (err) => {
          const status = err?.status || err?.getStatus?.() || 500;
          this.logUsage(request, status, startTime);
        },
      }),
    );
  }

  private logUsage(request: any, statusCode: number, startTime: number) {
    const apiKey = request.apiKey;
    const accountId = request.accountId || apiKey?.accountId;

    if (!apiKey || !accountId) {
      return;
    }

    const responseTime = Date.now() - startTime;
    const endpoint = request.route?.path || request.path || request.url;
    const method = request.method;
    const ip =
      (request.headers['x-forwarded-for'] as string) ||
      request.socket?.remoteAddress ||
      null;

    // Asynchronously log without blocking response
    this.apiKeysService
      .recordUsageLog({
        accountId,
        apiKeyId: apiKey.id,
        endpoint,
        method,
        statusCode,
        responseTime,
        ipAddress: ip,
      })
      .catch(() => {});
  }
}
