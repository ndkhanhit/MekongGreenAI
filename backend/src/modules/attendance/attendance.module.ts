import { Module, NestModule, MiddlewareConsumer, RequestMethod } from '@nestjs/common';
import { AttendanceController } from './attendance.controller';
import { WifiConfigController } from './wifi-config.controller';
import { TimeTrackingService } from './attendance.service';
import { QrCodeService } from './qr-code.service';
import { IpWhitelistMiddleware } from '../../common/middlewares/ip-whitelist.middleware';
import { CompanyWifiGuard } from '../../common/guards/company-wifi.guard';
import { DeviceVerificationGuard } from '../../common/guards/device-verification.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AuditLogService } from '../../common/audit/audit-log.service';
import { PrismaService } from '../../common/database/prisma.service';

@Module({
  controllers: [AttendanceController, WifiConfigController],
  providers: [
    TimeTrackingService,
    QrCodeService,
    CompanyWifiGuard,
    DeviceVerificationGuard,
    RolesGuard,
    AuditLogService,
    PrismaService,
  ],
  exports: [TimeTrackingService, QrCodeService, CompanyWifiGuard, DeviceVerificationGuard],
})
export class AttendanceModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(IpWhitelistMiddleware).forRoutes({
      path: 'api/v1/attendance/check-in',
      method: RequestMethod.POST,
    });
  }
}
