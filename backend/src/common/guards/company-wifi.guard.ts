import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Request } from 'express';
import { PrismaService } from '../database/prisma.service';
import { AuditLogService } from '../audit/audit-log.service';
import { extractRequestIp, extractUserIdFromRequest } from './roles.guard';

@Injectable()
export class CompanyWifiGuard implements CanActivate {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
  ) {}

  private ipToLong(ip: string): number | null {
    const parts = ip.split('.');
    if (parts.length !== 4) return null;
    let num = 0;
    for (const part of parts) {
      const octet = Number(part);
      if (Number.isNaN(octet) || octet < 0 || octet > 255) return null;
      num = (num << 8) + octet;
    }
    return num >>> 0;
  }

  public matchesIpOrCidr(clientIp: string, ruleIp: string): boolean {
    const cleanClient = clientIp.trim();
    const cleanRule = ruleIp.trim();
    if (!cleanRule.includes('/')) {
      return cleanClient === cleanRule;
    }
    const [subnet, prefixStr] = cleanRule.split('/');
    const prefix = Number(prefixStr);
    const ipLong = this.ipToLong(cleanClient);
    const subnetLong = this.ipToLong(subnet);
    if (ipLong === null || subnetLong === null || Number.isNaN(prefix)) {
      return false;
    }
    const mask = prefix === 0 ? 0 : (~0 << (32 - prefix)) >>> 0;
    return (ipLong & mask) === (subnetLong & mask);
  }

  async matchActiveCompanyRouter(clientIp: string) {
    const activeRouters = await this.prisma.wifiConfig.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'asc' },
    });

    for (const router of activeRouters) {
      if (this.matchesIpOrCidr(clientIp, router.publicIp)) {
        return router;
      }
    }
    return null;
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>();
    const clientIp = extractRequestIp(req);
    const userId = extractUserIdFromRequest(req) || (req.body as any)?.userId || null;

    const matchedRouter = await this.matchActiveCompanyRouter(clientIp);
    if (!matchedRouter) {
      await this.auditLog.record({
        actorId: userId,
        action: 'ATTENDANCE_INVALID_WIFI_BLOCKED',
        resourceType: 'wifi_configs',
        details: {
          attemptedIp: clientIp,
          path: req.path,
        },
        ipAddress: clientIp,
      });

      throw new ForbiddenException({
        statusCode: 403,
        errorCode: 'ERR_INVALID_WIFI',
        message: `Địa chỉ IP (${clientIp}) không khớp với Router WiFi văn phòng công ty. Vui lòng tắt 4G/5G và kết nối đúng mạng WiFi công ty để chấm công.`,
        detectedIp: clientIp,
      });
    }

    (req as any).verifiedIp = clientIp;
    (req as any).verifiedRouter = matchedRouter;
    return true;
  }
}
