import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Observable } from 'rxjs';

@Injectable()
export class JwtAuthGuard implements CanActivate {
  canActivate(
    context: ExecutionContext,
  ): boolean | Promise<boolean> | Observable<boolean> {
    const request = context.switchToHttp().getRequest();
    // Mock implementation for demonstration
    // In a real app, this extends AuthGuard('jwt') from @nestjs/passport
    request.user = { id: 'mock-user-id', companyId: 'mock-company-id', role: 'ADMIN' };
    return true;
  }
}
