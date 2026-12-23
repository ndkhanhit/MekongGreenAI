import {
  Controller,
  Post,
  Get,
  Delete,
  Param,
  Query,
  Req,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { Request } from 'express';
import { DevicesService } from './devices.service';
import { AuditLogService } from '../../common/audit/audit-log.service';
import {
  Roles,
  RolesGuard,
  extractRequestIp,
} from '../../common/guards/roles.guard';

@Controller('api/v1/admin')
@UseGuards(RolesGuard)
@Roles('ADMIN')
export class AdminDevicesController {
  constructor(
    private readonly devicesService: DevicesService,
    private readonly auditLog: AuditLogService,
  ) {}

  /**
   * [POST] /api/v1/admin/users/:id/device-enrollment
   * UC-04B.2 (STRICTLY ADMIN ONLY): Issues a 5-minute single-use QR enrollment token.
   */
  @Post('users/:id/device-enrollment')
  @HttpCode(HttpStatus.OK)
  async createDeviceEnrollment(
    @Param('id') targetUserId: string,
    @Req() req: Request,
  ) {
    const admin = (req as any).actor;
    const clientIp = extractRequestIp(req);
    return this.devicesService.createEnrollmentToken(
      targetUserId,
      admin.id,
      clientIp,
    );
  }

  /**
   * [GET] /api/v1/admin/devices
   * UC-04B.4 (STRICTLY ADMIN ONLY): Lists all registered employee attendance devices.
   */
  @Get('devices')
  async listDevices(@Query('status') status?: string) {
    return this.devicesService.listAllDevices(status);
  }

  /**
   * [DELETE] /api/v1/admin/devices/:id
   * UC-04B.4 (STRICTLY ADMIN ONLY): Revokes a bound device immediately (status -> REVOKED).
   */
  @Delete('devices/:id')
  @HttpCode(HttpStatus.OK)
  async revokeDevice(@Param('id') deviceId: string, @Req() req: Request) {
    const admin = (req as any).actor;
    const clientIp = extractRequestIp(req);
    return this.devicesService.revokeDevice(deviceId, admin.id, clientIp);
  }

  /**
   * [GET] /api/v1/admin/audit-logs
   * SRS Ch.4 Auditability: Returns recent immutable security & HR audit logs.
   */
  @Get('audit-logs')
  async getAuditLogs(@Query('limit') limit?: string) {
    return this.auditLog.getRecentLogs(limit ? Number(limit) : 50);
  }
}
