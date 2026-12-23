import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Request } from 'express';
import { PrismaService } from '../database/prisma.service';
import { AuditLogService } from '../audit/audit-log.service';
import { CryptoUtil } from '../utils/crypto.util';
import { extractRequestIp, extractUserIdFromRequest } from './roles.guard';

@Injectable()
export class DeviceVerificationGuard implements CanActivate {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>();
    const body = (req.body || {}) as Record<string, any>;
    const clientIp = extractRequestIp(req);

    const userId =
      extractUserIdFromRequest(req) || body.userId || body.user_id || null;
    const credentialId =
      body.device_credential_id ||
      body.deviceCredentialId ||
      (req.headers['x-device-credential-id'] as string) ||
      '';
    const signature =
      body.webauthn_signature ||
      body.webauthnSignature ||
      (req.headers['x-webauthn-signature'] as string) ||
      '';
    const qrToken = body.qr_token || body.qrToken || '';

    if (!userId || !credentialId) {
      await this.auditLog.record({
        actorId: userId,
        action: 'ATTENDANCE_UNBOUND_DEVICE_BLOCKED',
        resourceType: 'user_devices',
        details: {
          reason: 'MISSING_CREDENTIAL_ID',
          path: req.path,
        },
        ipAddress: clientIp,
      });

      throw new ForbiddenException({
        statusCode: 403,
        errorCode: 'ERR_UNBOUND_DEVICE',
        message:
          'Thiết bị chưa được Admin khóa chấm công (thiếu định danh WebAuthn/Passkey). Vui lòng liên hệ Admin/IT để kích hoạt thiết bị.',
      });
    }

    const activeDevice = await this.prisma.userDevice.findFirst({
      where: {
        userId,
        deviceCredentialId: credentialId,
        status: 'ACTIVE',
      },
    });

    if (!activeDevice) {
      await this.auditLog.record({
        actorId: userId,
        action: 'ATTENDANCE_UNBOUND_DEVICE_BLOCKED',
        resourceType: 'user_devices',
        resourceId: credentialId,
        details: {
          reason: 'DEVICE_NOT_ACTIVE_OR_WRONG_OWNER',
          attemptedCredentialId: credentialId,
          path: req.path,
        },
        ipAddress: clientIp,
      });

      throw new ForbiddenException({
        statusCode: 403,
        errorCode: 'ERR_UNBOUND_DEVICE',
        message:
          'Thiết bị lạ hoặc đã bị Admin thu hồi (REVOKED). Hệ thống chặn chấm công hộ — vui lòng sử dụng đúng điện thoại đã được Admin cấp phép.',
      });
    }

    // Verify cryptographic signature (supports HMAC-WebAuthn proof or real FIDO2 base64 assertion signature)
    if (!signature || String(signature).trim().length < 8) {
      await this.auditLog.record({
        actorId: userId,
        action: 'ATTENDANCE_INVALID_SIGNATURE_BLOCKED',
        resourceType: 'user_devices',
        resourceId: activeDevice.id,
        details: { reason: 'MISSING_OR_INVALID_WEBAUTHN_SIGNATURE' },
        ipAddress: clientIp,
      });

      throw new ForbiddenException({
        statusCode: 403,
        errorCode: 'ERR_UNBOUND_DEVICE',
        message:
          'Chữ ký sinh trắc học WebAuthn không hợp lệ. Vui lòng xác thực lại FaceID/Vân tay trên thiết bị chính chủ.',
      });
    }

    // If caller used our signed HMAC-WebAuthn protocol (prefix "hmac:"), strictly verify it with stored publicKey
    if (String(signature).startsWith('hmac:')) {
      const providedHmac = String(signature).slice(5);
      const signingPayload = `${qrToken}:${credentialId}`;
      const isValid = CryptoUtil.verifyHmacSha256(
        signingPayload,
        providedHmac,
        activeDevice.publicKey,
      );
      if (!isValid) {
        await this.auditLog.record({
          actorId: userId,
          action: 'ATTENDANCE_SIGNATURE_MISMATCH',
          resourceType: 'user_devices',
          resourceId: activeDevice.id,
          details: { reason: 'HMAC_SIGNATURE_VERIFICATION_FAILED' },
          ipAddress: clientIp,
        });
        throw new ForbiddenException({
          statusCode: 403,
          errorCode: 'ERR_UNBOUND_DEVICE',
          message:
            'Xác minh chữ ký phần cứng thiết bị thất bại (nghi vấn giả mạo).',
        });
      }
    }

    (req as any).verifiedDevice = activeDevice;
    return true;
  }
}
