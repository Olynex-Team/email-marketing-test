import { 
  Injectable, 
  CanActivate, 
  ExecutionContext, 
  ServiceUnavailableException 
} from '@nestjs/common';
import { Request } from 'express';

@Injectable()
export class MaintenanceGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    if (process.env.MAINTENANCE_MODE === 'true') {
      const request = context.switchToHttp().getRequest<Request>();
      
      // Explicitly allow GET, HEAD, OPTIONS
      if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
        return true;
      }
      
      // Maintenance Allowlist (Endpoints that MUST remain functional)
      const allowedPaths = [
        '/api/unsubscribe', // Public unsubscribe must remain available in maintenance mode
        '/api/v1/unsubscribe',
        '/api/health',
        '/health',
      ];
      
      // Check if the current request path matches any allowed paths (or starts with allowed path)
      const isAllowed = allowedPaths.some(path => request.path === path || request.path.startsWith(`${path}/`));
      
      if (isAllowed) {
        return true;
      }

      // Block all other mutating requests
      throw new ServiceUnavailableException('System is under maintenance. Please try again later.');
    }
    return true;
  }
}
