import { Module } from '@nestjs/common';
import { HrController } from './hr.controller';
import { HrService } from './hr.service';
import { PrismaService } from '../../common/database/prisma.service';
import { AuditLogService } from '../../common/audit/audit-log.service';

@Module({
  controllers: [HrController],
  providers: [HrService, PrismaService, AuditLogService],
  exports: [HrService],
})
export class HrModule {}
