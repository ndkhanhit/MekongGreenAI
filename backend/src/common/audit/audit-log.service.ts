import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service';

export interface AuditLogInput {
  actorId?: string | null;
  action: string;
  resourceType: string;
  resourceId?: string | null;
  details?: Record<string, any>;
  ipAddress?: string | null;
}

@Injectable()
export class AuditLogService {
  private readonly logger = new Logger(AuditLogService.name);

  constructor(private readonly prisma: PrismaService) {}

  async record(entry: AuditLogInput): Promise<void> {
    try {
      await this.prisma.auditLog.create({
        data: {
          actorId: entry.actorId || null,
          action: entry.action,
          resourceType: entry.resourceType,
          resourceId: entry.resourceId || null,
          details: entry.details ?? undefined,
          ipAddress: entry.ipAddress || null,
        },
      });
    } catch (error) {
      this.logger.warn(`AuditLog write warning: ${(error as Error).message}`);
    }
  }

  async getRecentLogs(limit = 50) {
    return this.prisma.auditLog.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        actor: {
          select: {
            id: true,
            employeeCode: true,
            fullName: true,
            email: true,
            role: true,
          },
        },
      },
    });
  }
}
