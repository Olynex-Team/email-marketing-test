import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface ApiResponse<T> {
  success: boolean;
  data: T;
}

@Injectable()
export class ApiResponseInterceptor<T> implements NestInterceptor<
  T,
  ApiResponse<T>
> {
  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiResponse<T>> {
    const request = context.switchToHttp().getRequest();
    const url: string = request.url || '';

    // Public API v1 endpoints use their own PublicApiResponseInterceptor
    // which wraps responses in { data, meta }. Skip dashboard wrapping
    // to prevent double-wrapping into { success: true, data: { data, meta } }.
    if (url.startsWith('/api/v1/') || url.startsWith('/v1/')) {
      return next.handle();
    }

    return next.handle().pipe(
      map((data: any) => {
        if (data && typeof data === 'object' && 'success' in data) {
          return data;
        }
        return {
          success: true,
          data,
        };
      }),
    );
  }
}
