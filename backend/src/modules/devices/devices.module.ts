import { Module } from '@nestjs/common';
import { AdminDevicesController } from './admin-devices.controller';
import { DevicesController } from './devices.controller';
import { DevicesService } from './devices.service';
import { PrismaService } from '../../common/database/prisma.service';
import { AuditLogService } from '../../common/audit/audit-log.service';
import { RolesGuard } from '../../common/guards/roles.guard';

@Module({
  controllers: [AdminDevicesController, DevicesController],
  providers: [DevicesService, PrismaService, AuditLogService, RolesGuard],
  exports: [DevicesService],
})
export class DevicesModule {}
