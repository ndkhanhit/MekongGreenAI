import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  GoneException,
  BadRequestException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import Redis from 'ioredis';
import * as QRCode from 'qrcode';
import { PrismaService } from '../../common/database/prisma.service';
import { AuditLogService } from '../../common/audit/audit-log.service';
import { CryptoUtil } from '../../common/utils/crypto.util';

interface EnrollmentRecord {
  token: string;
  targetUserId: string;
  targetUserName: string;
  targetEmployeeCode: string;
  adminId: string;
  issuedAt: number;
  expiresAt: number;
}

export interface BindDevicePayload {
  enrollmentToken: string;
  deviceCredentialId: string;
  publicKey: string;
  deviceName?: string;
}

@Injectable()
export class DevicesService {
  private readonly logger = new Logger(DevicesService.name);
  private redisClient: Redis | null = null;
  private readonly memoryEnrollments = new Map<string, EnrollmentRecord>();
  private readonly enrollmentTtlSeconds = 300; // 5 minutes per SRS UC-04B

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
  ) {
    try {
      this.redisClient = new Redis(process.env.REDIS_URL || 'redis://localhost:6395', {
        lazyConnect: true,
        maxRetriesPerRequest: 1,
      });
      this.redisClient.on('error', () => {
        // Fallback silently to in-memory enrollment store
      });
    } catch {
      this.redisClient = null;
    }
  }

  /**
   * UC-04B.2: Admin-only creation of a 5-minute single-use 256-bit device enrollment token + QR SVG.
   */
  async createEnrollmentToken(
    targetUserId: string,
    adminId: string,
    clientIp: string,
  ) {
    const targetUser = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: {
        id: true,
        employeeCode: true,
        fullName: true,
        email: true,
        department: true,
        status: true,
      },
    });

    if (!targetUser || targetUser.status !== 'ACTIVE') {
      throw new NotFoundException({
        statusCode: 404,
        errorCode: 'ERR_USER_NOT_ACTIVE',
        message: 'Không tìm thấy nhân viên đang hoạt động (ACTIVE) để cấp phép thiết bị.',
      });
    }

    const token = CryptoUtil.generateSecureToken256();
    const now = Date.now();
    const expiresAt = now + this.enrollmentTtlSeconds * 1000;

    const record: EnrollmentRecord = {
      token,
      targetUserId: targetUser.id,
      targetUserName: targetUser.fullName,
      targetEmployeeCode: targetUser.employeeCode,
      adminId,
      issuedAt: now,
      expiresAt,
    };

    const redisKey = `device:enrollment:${token}`;
    if (this.redisClient) {
      try {
        await this.redisClient.set(
          redisKey,
          JSON.stringify(record),
          'EX',
          this.enrollmentTtlSeconds,
        );
      } catch {
        // Fallback to memory map
      }
    }
    this.memoryEnrollments.set(token, record);

    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const enrollmentUrl = `${frontendUrl}/devices/activate?token=${encodeURIComponent(token)}`;
    const enrollmentQrSvg = await QRCode.toString(enrollmentUrl, {
      type: 'svg',
      width: 240,
      margin: 2,
      color: { dark: '#0f172a', light: '#ffffff' },
    });

    await this.auditLog.record({
      actorId: adminId,
      action: 'DEVICE_ENROLLMENT_CREATED',
      resourceType: 'user_devices',
      resourceId: targetUser.id,
      details: {
        targetUserId: targetUser.id,
        targetEmployeeCode: targetUser.employeeCode,
        expiresAt: new Date(expiresAt).toISOString(),
      },
      ipAddress: clientIp,
    });

    this.logger.log(
      `Admin ${adminId} created 5-min device enrollment token for ${targetUser.employeeCode}`,
    );

    return {
      enrollment_token: token,
      enrollment_qr_svg: enrollmentQrSvg,
      enrollment_url: enrollmentUrl,
      target_user_id: targetUser.id,
      target_user_name: targetUser.fullName,
      target_employee_code: targetUser.employeeCode,
      target_email: targetUser.email,
      expires_at: new Date(expiresAt).toISOString(),
      ttl_seconds: this.enrollmentTtlSeconds,
      issued_by: adminId,
    };
  }

  private async lookupEnrollment(token: string): Promise<EnrollmentRecord | null> {
    if (!token) return null;
    const redisKey = `device:enrollment:${token}`;

    if (this.redisClient) {
      try {
        const raw = await this.redisClient.get(redisKey);
        if (raw) {
          const parsed = JSON.parse(raw) as EnrollmentRecord;
          if (Date.now() <= parsed.expiresAt) return parsed;
        }
      } catch {
        // Fallback to memory store
      }
    }

    const mem = this.memoryEnrollments.get(token);
    if (mem && Date.now() <= mem.expiresAt) {
      return mem;
    }
    return null;
  }

  private async consumeEnrollment(token: string): Promise<void> {
    this.memoryEnrollments.delete(token);
    if (this.redisClient) {
      try {
        await this.redisClient.del(`device:enrollment:${token}`);
      } catch {
        // Ignore Redis deletion failure
      }
    }
  }

  async getEnrollmentPreview(token: string) {
    const enrollment = await this.lookupEnrollment(token);
    if (!enrollment) {
      throw new GoneException({
        statusCode: 410,
        errorCode: 'ERR_TOKEN_EXPIRED',
        message: 'Mã kích hoạt thiết bị đã hết hạn 5 phút hoặc đã được sử dụng.',
      });
    }
    return {
      valid: true,
      target_user_id: enrollment.targetUserId,
      target_user_name: enrollment.targetUserName,
      target_employee_code: enrollment.targetEmployeeCode,
      expires_at: new Date(enrollment.expiresAt).toISOString(),
      remaining_seconds: Math.max(
        0,
        Math.floor((enrollment.expiresAt - Date.now()) / 1000),
      ),
    };
  }

  /**
   * UC-04B.3: Employee scans Admin QR & submits WebAuthn/Passkey credential to bind device.
   * Atomically revokes any old ACTIVE devices of the employee and deletes single-use token.
   */
  async bindDevice(
    currentUserId: string,
    payload: BindDevicePayload,
    clientIp: string,
  ) {
    if (!payload.enrollmentToken || !payload.deviceCredentialId || !payload.publicKey) {
      throw new BadRequestException({
        statusCode: 400,
        errorCode: 'ERR_VALIDATION_FAILED',
        message:
          'Thiếu enrollment_token, device_credential_id hoặc public_key từ WebAuthn.',
      });
    }

    const enrollment = await this.lookupEnrollment(payload.enrollmentToken);
    if (!enrollment) {
      throw new GoneException({
        statusCode: 410,
        errorCode: 'ERR_TOKEN_EXPIRED',
        message:
          'Mã kích hoạt thiết bị không tồn tại, đã được sử dụng hoặc quá hạn 5 phút. Vui lòng yêu cầu Admin tạo mã mới.',
      });
    }

    // SRS UC-04B Exception E3: User mismatch (Employee A scans Employee B's QR) -> HTTP 403
    if (currentUserId !== enrollment.targetUserId) {
      await this.auditLog.record({
        actorId: currentUserId,
        action: 'DEVICE_BIND_USER_MISMATCH',
        resourceType: 'user_devices',
        resourceId: enrollment.targetUserId,
        details: {
          actualUserId: currentUserId,
          expectedUserId: enrollment.targetUserId,
        },
        ipAddress: clientIp,
      });

      throw new ForbiddenException({
        statusCode: 403,
        errorCode: 'ERR_USER_MISMATCH',
        message: `Mã kích hoạt này được Admin cấp riêng cho ${enrollment.targetUserName} (${enrollment.targetEmployeeCode}). Không thể liên kết với tài khoản khác!`,
      });
    }

    const duplicateCred = await this.prisma.userDevice.findUnique({
      where: { deviceCredentialId: payload.deviceCredentialId },
    });
    if (duplicateCred) {
      throw new ConflictException({
        statusCode: 409,
        errorCode: 'ERR_CREDENTIAL_EXISTS',
        message: 'Định danh WebAuthn credential này đã tồn tại trên hệ thống.',
      });
    }

    // Consume one-time token immediately to prevent replay
    await this.consumeEnrollment(payload.enrollmentToken);

    const boundDevice = await this.prisma.$transaction(async (tx) => {
      // Automatically revoke any previous ACTIVE devices for this employee
      await tx.userDevice.updateMany({
        where: {
          userId: currentUserId,
          status: 'ACTIVE',
        },
        data: {
          status: 'REVOKED',
          revokedAt: new Date(),
        },
      });

      return tx.userDevice.create({
        data: {
          userId: currentUserId,
          deviceCredentialId: payload.deviceCredentialId,
          publicKey: payload.publicKey,
          deviceName: (payload.deviceName || 'Personal Mobile Device').slice(0, 100),
          status: 'ACTIVE',
          registeredBy: enrollment.adminId,
        },
        include: {
          user: {
            select: {
              id: true,
              employeeCode: true,
              fullName: true,
              email: true,
              department: true,
            },
          },
          registeredByAdmin: {
            select: {
              id: true,
              employeeCode: true,
              fullName: true,
            },
          },
        },
      });
    });

    await this.auditLog.record({
      actorId: currentUserId,
      action: 'DEVICE_BOUND_ACTIVE',
      resourceType: 'user_devices',
      resourceId: boundDevice.id,
      details: {
        deviceCredentialId: boundDevice.deviceCredentialId,
        deviceName: boundDevice.deviceName,
        registeredByAdminId: enrollment.adminId,
      },
      ipAddress: clientIp,
    });

    return {
      device_id: boundDevice.id,
      user_id: boundDevice.userId,
      device_credential_id: boundDevice.deviceCredentialId,
      device_name: boundDevice.deviceName,
      status: boundDevice.status,
      registered_by: boundDevice.registeredBy,
      registered_at: boundDevice.registeredAt,
      device: boundDevice,
    };
  }

  /**
   * UC-04B.4: List all bound devices across the organization (Admin view).
   */
  async listAllDevices(status?: string) {
    const where: Record<string, any> = {};
    if (status === 'ACTIVE' || status === 'REVOKED') {
      where.status = status;
    }

    const devices = await this.prisma.userDevice.findMany({
      where,
      orderBy: [{ status: 'asc' }, { registeredAt: 'desc' }],
      include: {
        user: {
          select: {
            id: true,
            employeeCode: true,
            fullName: true,
            email: true,
            department: true,
            jobTitle: true,
            role: true,
          },
        },
        registeredByAdmin: {
          select: {
            id: true,
            employeeCode: true,
            fullName: true,
            email: true,
          },
        },
      },
    });

    return {
      total: devices.length,
      activeCount: devices.filter((d) => d.status === 'ACTIVE').length,
      revokedCount: devices.filter((d) => d.status === 'REVOKED').length,
      data: devices,
    };
  }

  async getMyActiveDevice(userId: string) {
    const device = await this.prisma.userDevice.findFirst({
      where: {
        userId,
        status: 'ACTIVE',
      },
      orderBy: { registeredAt: 'desc' },
      include: {
        registeredByAdmin: {
          select: {
            id: true,
            employeeCode: true,
            fullName: true,
          },
        },
      },
    });

    return {
      hasActiveDevice: Boolean(device),
      device,
    };
  }

  /**
   * UC-04B.4: Admin revokes a lost/replaced employee device immediately.
   */
  async revokeDevice(deviceId: string, adminId: string, clientIp: string) {
    const existing = await this.prisma.userDevice.findUnique({
      where: { id: deviceId },
      include: {
        user: { select: { id: true, employeeCode: true, fullName: true } },
      },
    });

    if (!existing) {
      throw new NotFoundException(`Không tìm thấy thiết bị #${deviceId}`);
    }

    const revokedAt = new Date();
    const updated = await this.prisma.userDevice.update({
      where: { id: deviceId },
      data: {
        status: 'REVOKED',
        revokedAt,
      },
    });

    await this.auditLog.record({
      actorId: adminId,
      action: 'DEVICE_REVOKED',
      resourceType: 'user_devices',
      resourceId: deviceId,
      details: {
        targetUserId: existing.userId,
        targetEmployeeCode: existing.user?.employeeCode,
        deviceName: existing.deviceName,
        deviceCredentialId: existing.deviceCredentialId,
      },
      ipAddress: clientIp,
    });

    return {
      device_id: updated.id,
      status: updated.status,
      revoked_at: updated.revokedAt,
      message: `Đã thu hồi thiết bị "${updated.deviceName}" của ${existing.user?.fullName}.`,
    };
  }
}
