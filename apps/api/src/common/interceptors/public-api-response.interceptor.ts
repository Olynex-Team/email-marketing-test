import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface PublicApiResponse<T> {
  data: T;
  meta: Record<string, any>;
}

@Injectable()
export class PublicApiResponseInterceptor<T> implements NestInterceptor<
  T,
  PublicApiResponse<T>
> {
  intercept(
    _context: ExecutionContext,
    next: CallHandler,
  ): Observable<PublicApiResponse<T>> {
    return next.handle().pipe(
      map((result) => {
        // If result already contains structured data and meta (e.g. from paginated service findAll)
        if (
          result &&
          typeof result === 'object' &&
          'data' in result &&
          'meta' in result
        ) {
          return {
            data: result.data,
            meta: result.meta || {},
          };
        }

        // If result is an array
        if (Array.isArray(result)) {
          return {
            data: result as unknown as T,
            meta: { total: result.length },
          };
        }

        // Single object or primitive
        return {
          data: (result === undefined ? null : result) as T,
          meta: {},
        };
      }),
    );
  }
}
