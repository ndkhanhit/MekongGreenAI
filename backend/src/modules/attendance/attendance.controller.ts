import {
  Controller,
  Post,
  Get,
  Body,
  Req,
  Headers,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { IsOptional, IsString, IsNumber } from 'class-validator';
import { Request } from 'express';
import { TimeTrackingService } from './attendance.service';
import { QrCodeService } from './qr-code.service';
import { CompanyWifiGuard } from '../../common/guards/company-wifi.guard';
import { DeviceVerificationGuard } from '../../common/guards/device-verification.guard';
import { extractUserIdFromRequest } from '../../common/guards/roles.guard';

export class CheckInRequestDto {
  @IsOptional()
  @IsString()
  userId?: string;

  @IsOptional()
  @IsString()
  action?: 'CHECK_IN' | 'CHECK_OUT' | 'AUTO';

  @IsOptional()
  @IsNumber()
  latitude?: number;

  @IsOptional()
  @IsNumber()
  longitude?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

export class QrAttendanceDto {
  @IsOptional()
  @IsString()
  userId?: string;

  @IsOptional()
  @IsString()
  qr_token?: string;

  @IsOptional()
  @IsString()
  qrToken?: string;

  @IsOptional()
  @IsString()
  device_credential_id?: string;

  @IsOptional()
  @IsString()
  deviceCredentialId?: string;

  @IsOptional()
  @IsString()
  webauthn_signature?: string;

  @IsOptional()
  @IsString()
  webauthnSignature?: string;

  @IsOptional()
  @IsNumber()
  break_hours?: number;

  @IsOptional()
  @IsString()
  notes?: string;
}

const DEFAULT_DEMO_USER_ID = '00000000-0000-0000-0000-000000000001';

@Controller('api/v1/attendance')
export class AttendanceController {
  constructor(
    private readonly timeTrackingService: TimeTrackingService,
    private readonly qrCodeService: QrCodeService,
  ) {}

  /**
   * [GET] /api/v1/attendance/qr-token
   * Kiosk/TV Mode endpoint: Generates a fresh HMAC-SHA256 dynamic QR SVG (TTL = 60s on Redis).
   */
  @Get('qr-token')
  async generateKioskQrToken(@Query('office') office?: string) {
    return this.qrCodeService.generateDynamicQr(
      office || 'MekongGreenAI HQ — Kiosk Entrance #01',
    );
  }

  /**
   * [POST] /api/v1/attendance/qr-checkin
   * UC-04.4 + UC-04B.5: 4-Layer Security Check-in
   * (1) JWT/User -> (2) CompanyWifiGuard -> (3) Redis Dynamic QR -> (4) DeviceVerificationGuard
   */
  @Post('qr-checkin')
  @HttpCode(HttpStatus.OK)
  @UseGuards(CompanyWifiGuard, DeviceVerificationGuard)
  async qrCheckIn(
    @Req() req: Request,
    @Body() body: QrAttendanceDto,
  ) {
    const userId =
      extractUserIdFromRequest(req) || body.userId || DEFAULT_DEMO_USER_ID;
    const qrToken = body.qr_token || body.qrToken || '';
    const verifiedRouter = (req as any).verifiedRouter;
    const verifiedIp = (req as any).verifiedIp || '127.0.0.1';
    const verifiedDevice = (req as any).verifiedDevice;

    return this.timeTrackingService.recordQrCheckIn({
      userId,
      qrToken,
      verifiedIp,
      verifiedRouterName: verifiedRouter?.routerName || 'Corporate WiFi',
      deviceId: verifiedDevice?.id,
      deviceName: verifiedDevice?.deviceName,
      notes: body.notes,
    });
  }

  /**
   * [POST] /api/v1/attendance/qr-checkout
   * UC-04.5 + UC-04B.5: 4-Layer Security Check-out + Auto-calculate total_working_hours.
   */
  @Post('qr-checkout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(CompanyWifiGuard, DeviceVerificationGuard)
  async qrCheckOut(
    @Req() req: Request,
    @Body() body: QrAttendanceDto,
  ) {
    const userId =
      extractUserIdFromRequest(req) || body.userId || DEFAULT_DEMO_USER_ID;
    const qrToken = body.qr_token || body.qrToken || '';
    const verifiedRouter = (req as any).verifiedRouter;
    const verifiedIp = (req as any).verifiedIp || '127.0.0.1';
    const verifiedDevice = (req as any).verifiedDevice;

    return this.timeTrackingService.recordQrCheckOut({
      userId,
      qrToken,
      verifiedIp,
      verifiedRouterName: verifiedRouter?.routerName || 'Corporate WiFi',
      deviceId: verifiedDevice?.id,
      deviceName: verifiedDevice?.deviceName,
      breakHours: body.break_hours,
      notes: body.notes,
    });
  }

  /**
   * [GET] /api/v1/attendance/history
   * UC-04.9: Returns personal attendance history (check-in, check-out, total_working_hours).
   */
  @Get('history')
  async getAttendanceHistory(
    @Req() req: Request,
    @Query('userId') queryUserId?: string,
    @Query('month') month?: string,
    @Query('year') year?: string,
    @Headers('x-user-id') headerUserId?: string,
  ) {
    const userId =
      queryUserId ||
      extractUserIdFromRequest(req) ||
      headerUserId ||
      DEFAULT_DEMO_USER_ID;

    return this.timeTrackingService.getAttendanceHistory(
      userId,
      month ? Number(month) : undefined,
      year ? Number(year) : undefined,
    );
  }

  /**
   * [POST] /api/v1/attendance/check-in
   * Legacy WiFi/GPS quick check-in/out endpoint.
   */
  @Post('check-in')
  async checkInOrOut(
    @Req() req: Request,
    @Body() body: CheckInRequestDto,
    @Headers('x-user-id') headerUserId?: string,
  ) {
    const userId =
      body?.userId ||
      extractUserIdFromRequest(req) ||
      headerUserId ||
      DEFAULT_DEMO_USER_ID;

    return this.timeTrackingService.recordCheckInOrOut({
      userId,
      action: body?.action || 'AUTO',
      clientIp: (req as any).clientIp || req.ip,
      isOfficeWifiValid: (req as any).isOfficeWifiValid ?? true,
      latitude: body?.latitude,
      longitude: body?.longitude,
      notes: body?.notes,
    });
  }

  @Get('today')
  async getTodayStatus(
    @Req() req: Request,
    @Query('userId') queryUserId?: string,
    @Headers('x-user-id') headerUserId?: string,
  ) {
    const userId =
      queryUserId ||
      extractUserIdFromRequest(req) ||
      headerUserId ||
      DEFAULT_DEMO_USER_ID;
    return this.timeTrackingService.getTodayStatus(userId);
  }
}
