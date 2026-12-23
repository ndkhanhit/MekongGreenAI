import {
  Controller,
  Post,
  Get,
  Body,
  Query,
  Req,
  Headers,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { Request } from 'express';
import { DevicesService } from './devices.service';
import {
  extractRequestIp,
  extractUserIdFromRequest,
} from '../../common/guards/roles.guard';

export class BindDeviceRequestDto {
  enrollment_token?: string;
  enrollmentToken?: string;
  device_credential_id?: string;
  deviceCredentialId?: string;
  public_key?: string;
  publicKey?: string;
  device_name?: string;
  deviceName?: string;
  userId?: string;
}

const DEFAULT_DEMO_USER_ID = '00000000-0000-0000-0000-000000000001';

@Controller('api/v1/devices')
export class DevicesController {
  constructor(private readonly devicesService: DevicesService) {}

  /**
   * [GET] /api/v1/devices/enrollment-info?token=...
   * Previews enrollment target user before employee performs WebAuthn FaceID/TouchID.
   */
  @Get('enrollment-info')
  async getEnrollmentInfo(@Query('token') token: string) {
    return this.devicesService.getEnrollmentPreview(token);
  }

  /**
   * [POST] /api/v1/devices/bind
   * UC-04B.3: Binds employee's WebAuthn/Passkey device using Admin's 1-time enrollment_token.
   */
  @Post('bind')
  @HttpCode(HttpStatus.CREATED)
  async bindDevice(
    @Req() req: Request,
    @Body() body: BindDeviceRequestDto,
    @Headers('x-user-id') headerUserId?: string,
  ) {
    const userId =
      extractUserIdFromRequest(req) ||
      body.userId ||
      headerUserId ||
      DEFAULT_DEMO_USER_ID;
    const clientIp = extractRequestIp(req);

    return this.devicesService.bindDevice(
      userId,
      {
        enrollmentToken: body.enrollment_token || body.enrollmentToken || '',
        deviceCredentialId:
          body.device_credential_id || body.deviceCredentialId || '',
        publicKey: body.public_key || body.publicKey || '',
        deviceName: body.device_name || body.deviceName,
      },
      clientIp,
    );
  }

  /**
   * [GET] /api/v1/devices/my-device
   * Returns current employee's ACTIVE bound attendance device.
   */
  @Get('my-device')
  async getMyDevice(
    @Req() req: Request,
    @Query('userId') queryUserId?: string,
    @Headers('x-user-id') headerUserId?: string,
  ) {
    const userId =
      queryUserId ||
      extractUserIdFromRequest(req) ||
      headerUserId ||
      DEFAULT_DEMO_USER_ID;
    return this.devicesService.getMyActiveDevice(userId);
  }
}
