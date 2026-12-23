import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { PrismaService } from '../database/prisma.service';
import { AuditLogService } from '../audit/audit-log.service';

export const ROLES_KEY = 'hris_roles';
export const Roles = (...roles: string[]) => SetMetadata(ROLES_KEY, roles);

export function extractRequestIp(req: Request): string {
  const raw =
    (req.headers['x-forwarded-for'] as string) ||
    (req.headers['x-real-ip'] as string) ||
    req.socket?.remoteAddress ||
    '127.0.0.1';
  const first = raw.split(',')[0].trim();
  return first.startsWith('::ffff:') ? first.replace('::ffff:', '') : first;
}

export function extractUserIdFromRequest(req: Request): string | null {
  const authUser = (req as any).user;
  if (authUser?.id || authUser?.sub) {
    return authUser.id || authUser.sub;
  }

  const authHeader = req.headers['authorization'];
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    try {
      const token = authHeader.slice(7).trim();
      const parts = token.split('.');
      if (parts.length === 3) {
        const payload = JSON.parse(
          Buffer.from(parts[1], 'base64url').toString('utf-8'),
        );
        if (payload.sub || payload.id) {
          return payload.sub || payload.id;
        }
      }
    } catch {
      // Ignore malformed JWT here
    }
  }

  const headerUserId = req.headers['x-user-id'];
  if (typeof headerUserId === 'string' && headerUserId.trim().length > 0) {
    return headerUserId.trim();
  }

  return null;
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    const req = context.switchToHttp().getRequest<Request>();
    const clientIp = extractRequestIp(req);
    const userId = extractUserIdFromRequest(req);

    let resolvedUser: any = null;
    if (userId) {
      resolvedUser = await this.prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          employeeCode: true,
          email: true,
          fullName: true,
          role: true,
          department: true,
          status: true,
        },
      });
    }

    if (resolvedUser) {
      (req as any).actor = resolvedUser;
    }

    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    // Check explicit role header override only when no userId was matched (strictly blocked if userId IS matched!)
    const resolvedRole = resolvedUser?.role ? String(resolvedUser.role) : null;

    if (!resolvedRole || !requiredRoles.includes(resolvedRole)) {
      await this.auditLog.record({
        actorId: resolvedUser?.id || null,
        action: 'RBAC_ACCESS_DENIED',
        resourceType: req.path,
        details: {
          requiredRoles,
          actualRole: resolvedRole || 'ANONYMOUS',
          method: req.method,
        },
        ipAddress: clientIp,
      });

      const isAdminOnly =
        requiredRoles.length === 1 && requiredRoles[0] === 'ADMIN';

      throw new ForbiddenException({
        statusCode: 403,
        errorCode: isAdminOnly ? 'ERR_ADMIN_ONLY' : 'ERR_FORBIDDEN',
        message: isAdminOnly
          ? 'Chỉ quản trị viên (ADMIN) mới có quyền thực hiện thao tác này.'
          : `Yêu cầu quyền [${requiredRoles.join(' / ')}] để truy cập tài nguyên này.`,
      });
    }

    return true;
  }
}
