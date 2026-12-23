import {
  Injectable,
  BadRequestException,
  ForbiddenException,
  ConflictException,
  NotFoundException,
  Logger,
} from '@nestjs/common';
import Redis from 'ioredis';
import { PrismaService } from '../../common/database/prisma.service';
import { QrCodeService } from './qr-code.service';

export interface CheckInOutRequestPayload {
  userId: string;
  action?: 'CHECK_IN' | 'CHECK_OUT' | 'AUTO';
  clientIp?: string;
  isOfficeWifiValid?: boolean;
  latitude?: number;
  longitude?: number;
  notes?: string;
}

export interface QrAttendancePayload {
  userId: string;
  qrToken: string;
  verifiedIp: string;
  verifiedRouterName: string;
  deviceId: string;
  deviceName?: string;
  breakHours?: number;
  notes?: string;
}

@Injectable()
export class TimeTrackingService {
  private readonly logger = new Logger(TimeTrackingService.name);
  private redisClient: Redis | null = null;
  private readonly memoryLockCache = new Map<string, number>();

  private readonly officeLat = Number(process.env.OFFICE_LATITUDE || 10.776889);
  private readonly officeLng = Number(process.env.OFFICE_LONGITUDE || 106.700806);
  private readonly maxRadiusMeters = Number(process.env.OFFICE_RADIUS_METERS || 300);
  private readonly cooldownSeconds = Number(
    process.env.REDIS_CHECKIN_COOLDOWN_SECONDS || 2,
  );
  private readonly qrSpamLockSeconds = Number(
    process.env.QR_DUPLICATE_LOCK_SECONDS || 300,
  );

  constructor(
    private readonly prisma: PrismaService,
    private readonly qrCodeService: QrCodeService,
  ) {
    try {
      this.redisClient = new Redis(process.env.REDIS_URL || 'redis://localhost:6395', {
        lazyConnect: true,
        maxRetriesPerRequest: 1,
      });
      this.redisClient.on('error', () => {
        // Fallback silently to in-memory lock cache if Redis is offline
      });
    } catch {
      this.redisClient = null;
    }
  }

  /**
   * Computes Haversine distance in meters between two GPS coordinates.
   */
  public calculateDistanceMeters(
    lat1: number,
    lon1: number,
    lat2: number,
    lon2: number,
  ): number {
    const toRad = (deg: number) => (deg * Math.PI) / 180;
    const R = 6371000;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(lat1)) *
        Math.cos(toRad(lat2)) *
        Math.sin(dLon / 2) *
        Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c * 100) / 100;
  }

  private async acquireAntiSpamLock(
    cacheKey: string,
    ttlSeconds: number,
    asConflict = false,
  ): Promise<void> {
    const now = Date.now();

    if (this.redisClient) {
      try {
        const existing = await this.redisClient.get(cacheKey);
        if (existing) {
          if (asConflict) {
            throw new ConflictException({
              statusCode: 409,
              errorCode: 'ERR_ALREADY_CHECKED_IN',
              message:
                'Bạn đã Check-in trước đó trong vòng 5 phút. Hệ thống chống spam đã chặn thao tác trùng lặp.',
            });
          }
          throw new BadRequestException(
            `Vui lòng đợi ${ttlSeconds} giây giữa các lần bấm liên tiếp.`,
          );
        }
        await this.redisClient.set(cacheKey, String(now), 'EX', ttlSeconds);
        return;
      } catch (err) {
        if (
          err instanceof BadRequestException ||
          err instanceof ConflictException
        ) {
          throw err;
        }
      }
    }

    const expiresAt = this.memoryLockCache.get(cacheKey);
    if (expiresAt && expiresAt > now) {
      if (asConflict) {
        throw new ConflictException({
          statusCode: 409,
          errorCode: 'ERR_ALREADY_CHECKED_IN',
          message:
            'Bạn đã Check-in trước đó trong vòng 5 phút. Hệ thống chống spam đã chặn thao tác trùng lặp.',
        });
      }
      const remainingSec = Math.ceil((expiresAt - now) / 1000);
      throw new BadRequestException(
        `Thao tác quá nhanh. Vui lòng thử lại sau ${remainingSec} giây.`,
      );
    }
    this.memoryLockCache.set(cacheKey, now + ttlSeconds * 1000);
  }

  /**
   * UC-04.4: QR Check-in protected by 4 security layers:
   * (1) JWT/User -> (2) CompanyWifiGuard -> (3) QrCodeService (Redis TTL 60s) -> (4) DeviceVerificationGuard (WebAuthn)
   */
  async recordQrCheckIn(payload: QrAttendancePayload) {
    const qrSession = await this.qrCodeService.verifyQrToken(payload.qrToken);

    const user = await this.prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        employeeCode: true,
        fullName: true,
        email: true,
        department: true,
        jobTitle: true,
      },
    });

    if (!user) {
      throw new NotFoundException(`Nhân viên ${payload.userId} không tồn tại.`);
    }

    const now = new Date();
    const workDate = new Date(
      Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()),
    );

    const existing = await this.prisma.attendanceRecord.findUnique({
      where: {
        userId_workDate: { userId: payload.userId, workDate },
      },
    });

    // SRS UC-04 Exception E4: Duplicate check-in within 5 minutes -> HTTP 409 ERR_ALREADY_CHECKED_IN
    if (existing?.checkInTime && !existing.checkOutTime) {
      const diffSeconds = (now.getTime() - new Date(existing.checkInTime).getTime()) / 1000;
      if (diffSeconds < this.qrSpamLockSeconds) {
        throw new ConflictException({
          statusCode: 409,
          errorCode: 'ERR_ALREADY_CHECKED_IN',
          message: `Nhân viên ${user.fullName} đã Check-in lúc ${new Date(
            existing.checkInTime,
          ).toLocaleTimeString('vi-VN')}. Không thể Check-in trùng lặp trong vòng 5 phút.`,
          existingRecord: existing,
        });
      }
    }

    const shiftStartHour = 9;
    const isLate =
      now.getHours() > shiftStartHour ||
      (now.getHours() === shiftStartHour && now.getMinutes() > 15);
    const status = isLate ? 'LATE' : 'ON_TIME';

    const record = await this.prisma.attendanceRecord.upsert({
      where: {
        userId_workDate: { userId: payload.userId, workDate },
      },
      update: {
        checkInTime: now,
        checkOutTime: null,
        checkInIp: payload.verifiedIp,
        verifiedIp: payload.verifiedIp,
        verifiedRouter: payload.verifiedRouterName,
        qrSessionId: qrSession.sessionId,
        deviceId: payload.deviceId,
        method: 'QR',
        workingHours: 0,
        totalWorkingHours: 0,
        overtimeHours: 0,
        status,
        notes: payload.notes,
      },
      create: {
        userId: payload.userId,
        workDate,
        checkInTime: now,
        checkInIp: payload.verifiedIp,
        verifiedIp: payload.verifiedIp,
        verifiedRouter: payload.verifiedRouterName,
        qrSessionId: qrSession.sessionId,
        deviceId: payload.deviceId,
        method: 'QR',
        workingHours: 0,
        totalWorkingHours: 0,
        breakHours: 1.0,
        overtimeHours: 0,
        status,
        notes: payload.notes,
      },
      include: {
        device: {
          select: { id: true, deviceName: true, deviceCredentialId: true },
        },
      },
    });

    this.logger.log(
      `[QR Check-in] ${user.employeeCode} (${user.fullName}) via ${payload.verifiedRouterName} [${payload.verifiedIp}]`,
    );

    return {
      action: 'QR_CHECK_IN',
      message: `Check-in QR thành công! Xin chào ${user.fullName}.`,
      employee_name: user.fullName,
      employee_code: user.employeeCode,
      department: user.department,
      check_in_time: record.checkInTime,
      check_out_time: record.checkOutTime,
      total_working_hours: Number(record.totalWorkingHours),
      status: record.status,
      verified_router: payload.verifiedRouterName,
      verified_ip: payload.verifiedIp,
      qr_session_id: qrSession.sessionId,
      device_id: payload.deviceId,
      device_name: payload.deviceName || record.device?.deviceName,
      record,
    };
  }

  /**
   * UC-04.5: QR Check-out protected by 4 security layers.
   * Automatically computes total_working_hours = (check_out_time - check_in_time) - break_hours.
   */
  async recordQrCheckOut(payload: QrAttendancePayload) {
    const qrSession = await this.qrCodeService.verifyQrToken(payload.qrToken);

    const user = await this.prisma.user.findUnique({
      where: { id: payload.userId },
      select: {
        id: true,
        employeeCode: true,
        fullName: true,
        department: true,
      },
    });

    if (!user) {
      throw new NotFoundException(`Nhân viên ${payload.userId} không tồn tại.`);
    }

    const now = new Date();
    const workDate = new Date(
      Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()),
    );

    const existing = await this.prisma.attendanceRecord.findUnique({
      where: {
        userId_workDate: { userId: payload.userId, workDate },
      },
    });

    // SRS UC-04 Exception E5: Checkout without check-in -> HTTP 400
    if (!existing || !existing.checkInTime) {
      throw new BadRequestException({
        statusCode: 400,
        errorCode: 'ERR_NO_CHECKIN_FOUND',
        message:
          'Không tìm thấy bản ghi Check-in trong ngày hôm nay. Vui lòng gửi đơn giải trình công cho HR/PM.',
      });
    }

    const elapsedMs = Math.max(
      0,
      now.getTime() - new Date(existing.checkInTime).getTime(),
    );
    const rawHours = elapsedMs / (1000 * 60 * 60);
    // Deduct standard 1h lunch break when shift spans >= 5 hours (or use custom breakHours if specified)
    const appliedBreakHours =
      payload.breakHours !== undefined
        ? Number(payload.breakHours)
        : rawHours >= 5
        ? Number(existing.breakHours ?? 1.0)
        : 0;

    const totalWorkingHours = Math.max(
      0.01,
      Math.round(Math.max(0, rawHours - appliedBreakHours) * 100) / 100,
    );
    const regularHours = Math.min(8, totalWorkingHours);
    const overtimeHours = Math.max(
      0,
      Math.round((totalWorkingHours - 8) * 100) / 100,
    );

    const updated = await this.prisma.attendanceRecord.update({
      where: { id: existing.id },
      data: {
        checkOutTime: now,
        checkOutIp: payload.verifiedIp,
        verifiedIp: payload.verifiedIp,
        verifiedRouter: payload.verifiedRouterName,
        qrSessionId: qrSession.sessionId,
        deviceId: payload.deviceId,
        method: 'QR',
        breakHours: appliedBreakHours,
        workingHours: regularHours,
        totalWorkingHours,
        overtimeHours,
        status: 'COMPLETED',
        notes: payload.notes || existing.notes,
      },
      include: {
        device: {
          select: { id: true, deviceName: true, deviceCredentialId: true },
        },
      },
    });

    this.logger.log(
      `[QR Check-out] ${user.employeeCode} (${user.fullName}) total=${totalWorkingHours}h (break=${appliedBreakHours}h, OT=${overtimeHours}h)`,
    );

    return {
      action: 'QR_CHECK_OUT',
      message: `Check-out QR thành công! Tổng giờ làm hôm nay: ${totalWorkingHours} giờ.`,
      employee_name: user.fullName,
      employee_code: user.employeeCode,
      department: user.department,
      check_in_time: updated.checkInTime,
      check_out_time: updated.checkOutTime,
      break_hours: appliedBreakHours,
      total_working_hours: totalWorkingHours,
      overtime_hours: overtimeHours,
      status: updated.status,
      verified_router: payload.verifiedRouterName,
      verified_ip: payload.verifiedIp,
      qr_session_id: qrSession.sessionId,
      device_id: payload.deviceId,
      record: updated,
    };
  }

  /**
   * UC-04.9: Personal attendance history with summary metrics.
   */
  async getAttendanceHistory(userId: string, month?: number, year?: number) {
    const where: Record<string, any> = { userId };

    if (month && year) {
      const start = new Date(Date.UTC(year, month - 1, 1));
      const end = new Date(Date.UTC(year, month, 0, 23, 59, 59));
      where.workDate = { gte: start, lte: end };
    }

    const records = await this.prisma.attendanceRecord.findMany({
      where,
      orderBy: { workDate: 'desc' },
      take: 60,
      include: {
        device: {
          select: {
            id: true,
            deviceName: true,
            deviceCredentialId: true,
            status: true,
          },
        },
      },
    });

    const summary = records.reduce(
      (acc, r) => {
        const hrs =
          Number(r.totalWorkingHours) > 0
            ? Number(r.totalWorkingHours)
            : Number(r.workingHours);
        acc.totalDays += 1;
        acc.totalWorkingHours = Math.round((acc.totalWorkingHours + hrs) * 100) / 100;
        acc.totalOvertimeHours =
          Math.round((acc.totalOvertimeHours + Number(r.overtimeHours)) * 100) / 100;
        if (r.status === 'LATE') acc.lateDays += 1;
        if (r.checkInTime && !r.checkOutTime) acc.incompleteDays += 1;
        return acc;
      },
      {
        totalDays: 0,
        totalWorkingHours: 0,
        totalOvertimeHours: 0,
        lateDays: 0,
        incompleteDays: 0,
      },
    );

    return {
      userId,
      summary,
      data: records,
    };
  }

  /**
   * Legacy WiFi/GPS quick Check-in / Check-out kept for backwards compatibility.
   */
  async recordCheckInOrOut(payload: CheckInOutRequestPayload) {
    if (!payload.userId) {
      throw new BadRequestException('Thiếu thông tin định danh nhân viên (userId).');
    }

    let distanceMeters: number | null = null;
    const hasGps =
      typeof payload.latitude === 'number' && typeof payload.longitude === 'number';

    if (hasGps) {
      distanceMeters = this.calculateDistanceMeters(
        payload.latitude!,
        payload.longitude!,
        this.officeLat,
        this.officeLng,
      );
    }

    const isGpsValid =
      distanceMeters !== null && distanceMeters <= this.maxRadiusMeters;
    const isWifiValid = Boolean(payload.isOfficeWifiValid);

    if (!isWifiValid && !isGpsValid) {
      throw new ForbiddenException(
        distanceMeters !== null
          ? `Vị trí GPS cách văn phòng ${distanceMeters}m (vượt quá bán kính cho phép ${this.maxRadiusMeters}m) và không thuộc mạng WiFi nội bộ.`
          : 'Không thể xác thực WiFi văn phòng hoặc tọa độ GPS hợp lệ.',
      );
    }

    const method =
      isWifiValid && isGpsValid ? 'HYBRID' : isWifiValid ? 'WIFI' : 'GPS';

    const now = new Date();
    const workDate = new Date(
      Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()),
    );

    const existingRecord = await this.prisma.attendanceRecord.findUnique({
      where: {
        userId_workDate: {
          userId: payload.userId,
          workDate,
        },
      },
    });

    const isCheckOut =
      payload.action === 'CHECK_OUT' ||
      (payload.action === 'AUTO' &&
        existingRecord?.checkInTime != null &&
        existingRecord?.checkOutTime == null);

    await this.acquireAntiSpamLock(
      `attendance:cooldown:${payload.userId}:${isCheckOut ? 'CHECK_OUT' : 'CHECK_IN'}`,
      this.cooldownSeconds,
    );

    if (!isCheckOut) {
      const shiftStartHour = 9;
      const isLate =
        now.getHours() > shiftStartHour ||
        (now.getHours() === shiftStartHour && now.getMinutes() > 15);

      const record = await this.prisma.attendanceRecord.upsert({
        where: {
          userId_workDate: {
            userId: payload.userId,
            workDate,
          },
        },
        update: {
          checkInTime: now,
          checkOutTime: null,
          checkInIp: payload.clientIp,
          verifiedIp: payload.clientIp,
          latitude: payload.latitude,
          longitude: payload.longitude,
          distanceFromOfficeMeters: distanceMeters,
          method,
          status: isLate ? 'LATE' : 'ON_TIME',
          notes: payload.notes,
        },
        create: {
          userId: payload.userId,
          workDate,
          checkInTime: now,
          checkInIp: payload.clientIp,
          verifiedIp: payload.clientIp,
          latitude: payload.latitude,
          longitude: payload.longitude,
          distanceFromOfficeMeters: distanceMeters,
          method,
          status: isLate ? 'LATE' : 'ON_TIME',
          notes: payload.notes,
        },
      });

      return {
        action: 'CHECK_IN',
        message: 'Check-in thành công!',
        record,
      };
    }

    if (!existingRecord || !existingRecord.checkInTime) {
      throw new BadRequestException(
        'Bạn chưa thực hiện Check-in trong ngày hôm nay nên không thể Check-out.',
      );
    }

    const elapsedMs = Math.max(
      0,
      now.getTime() - new Date(existingRecord.checkInTime).getTime(),
    );
    const totalHours = Math.max(
      0.01,
      Math.round((elapsedMs / (1000 * 60 * 60)) * 100) / 100,
    );
    const workingHours = Math.min(8, totalHours);
    const overtimeHours = Math.max(0, Math.round((totalHours - 8) * 100) / 100);

    const updatedRecord = await this.prisma.attendanceRecord.update({
      where: { id: existingRecord.id },
      data: {
        checkOutTime: now,
        checkOutIp: payload.clientIp,
        verifiedIp: payload.clientIp,
        latitude: payload.latitude ?? existingRecord.latitude,
        longitude: payload.longitude ?? existingRecord.longitude,
        distanceFromOfficeMeters:
          distanceMeters ?? existingRecord.distanceFromOfficeMeters,
        workingHours,
        totalWorkingHours: totalHours,
        overtimeHours,
        status: 'COMPLETED',
        notes: payload.notes || existingRecord.notes,
      },
    });

    return {
      action: 'CHECK_OUT',
      message: 'Check-out thành công!',
      record: updatedRecord,
    };
  }

  async getTodayStatus(userId: string) {
    const now = new Date();
    const workDate = new Date(
      Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()),
    );

    const record = await this.prisma.attendanceRecord.findUnique({
      where: {
        userId_workDate: {
          userId,
          workDate,
        },
      },
      include: {
        device: {
          select: { id: true, deviceName: true, deviceCredentialId: true },
        },
      },
    });

    return {
      workDate: workDate.toISOString().slice(0, 10),
      hasCheckedIn: Boolean(record?.checkInTime),
      hasCheckedOut: Boolean(record?.checkOutTime),
      record,
    };
  }
}

export { TimeTrackingService as AttendanceService };
