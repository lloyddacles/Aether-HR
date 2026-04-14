import { ForbiddenException } from '@nestjs/common';
import type { AuthUser } from './decorators/current-user.decorator';

export function requireTenantId(auth: AuthUser): string {
  if (!auth.tenantId) {
    throw new ForbiddenException('Tenant context required');
  }
  return auth.tenantId;
}
