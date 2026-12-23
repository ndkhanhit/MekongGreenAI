import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service';
import { SlackService } from '../../integrations/slack/slack.service';
import {
  CreateLeaveRequestDto,
  CreateOvertimeRequestDto,
  ApproveOrRejectRequestDto,
  LeaveRequestTypeEnum,
  ApprovalStatusEnum,
} from './dto/leave-request.dto';

@Injectable()
export class LeaveService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly slackService: SlackService,
  ) {}

  public calculateBusinessDays(startStr: string, endStr: string): number {
    const start = new Date(startStr);
    const end = new Date(endStr);
    if (end < start) {
      throw new BadRequestException({
        statusCode: 400,
        errorCode: 'ERR_VALIDATION_FAILED',
        message: 'Ngày kết thúc nghỉ phép không được nhỏ hơn ngày bắt đầu.',
      });
    }

    let count = 0;
    const cursor = new Date(start);
    while (cursor <= end) {
      const dayOfWeek = cursor.getDay();
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        count += 1;
      }
      cursor.setDate(cursor.getDate() + 1);
    }
    return Math.max(0.5, count);
  }

  async getRemainingLeaveBalance(userId: string, year = new Date().getFullYear()) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException(`Không tìm thấy nhân viên với ID ${userId}`);
    }

    const yearStart = new Date(`${year}-01-01T00:00:00.000Z`);
    const yearEnd = new Date(`${year}-12-31T23:59:59.999Z`);

    const requests = await this.prisma.leaveRequest.findMany({
      where: {
        userId,
        requestType: LeaveRequestTypeEnum.ANNUAL_LEAVE,
        startDate: { gte: yearStart, lte: yearEnd },
        status: {
          in: [ApprovalStatusEnum.APPROVED, ApprovalStatusEnum.PENDING],
        },
      },
    });

    const usedDays = requests
      .filter((r) => r.status === ApprovalStatusEnum.APPROVED)
      .reduce((sum, r) => sum + Number(r.totalDays), 0);

    const pendingDays = requests
      .filter((r) => r.status === ApprovalStatusEnum.PENDING)
      .reduce((sum, r) => sum + Number(r.totalDays), 0);

    const annualQuota = Number(user.annualLeaveQuota);
    const remainingDays = Math.max(0, annualQuota - usedDays - pendingDays);

    return {
      userId: user.id,
      fullName: user.fullName,
      year,
      annualQuota,
      usedDays,
      pendingDays,
      remainingDays,
    };
  }

  async submitLeaveRequest(dto: CreateLeaveRequestDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: dto.userId },
      include: { manager: true },
    });

    if (!user) {
      throw new NotFoundException(`Nhân viên ${dto.userId} không tồn tại.`);
    }

    const startDate = new Date(dto.startDate);
    const endDate = new Date(dto.endDate);
    if (endDate < startDate) {
      throw new BadRequestException({
        statusCode: 400,
        errorCode: 'ERR_VALIDATION_FAILED',
        message: 'Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu.',
      });
    }

    const requestedDays =
      dto.totalDays ?? this.calculateBusinessDays(dto.startDate, dto.endDate);

    // Check remaining paid annual leave balance (SRS UC-05 Exception E1)
    if (dto.requestType === LeaveRequestTypeEnum.ANNUAL_LEAVE) {
      const balance = await this.getRemainingLeaveBalance(dto.userId);
      if (requestedDays > balance.remainingDays) {
        throw new BadRequestException({
          statusCode: 400,
          errorCode: 'ERR_INSUFFICIENT_LEAVE_BALANCE',
          message: `Số ngày xin nghỉ phép năm (${requestedDays} ngày) vượt quá quỹ phép còn lại (${balance.remainingDays} ngày). Gợi ý: Chuyển sang nghỉ không lương (UNPAID_LEAVE).`,
          remainingDays: balance.remainingDays,
        });
      }
    }

    // Check overlapping active/pending leave request (except OVERTIME)
    if (dto.requestType !== LeaveRequestTypeEnum.OVERTIME) {
      const overlap = await this.prisma.leaveRequest.findFirst({
        where: {
          userId: dto.userId,
          requestType: { not: LeaveRequestTypeEnum.OVERTIME },
          status: { in: [ApprovalStatusEnum.PENDING, ApprovalStatusEnum.APPROVED] },
          startDate: { lte: endDate },
          endDate: { gte: startDate },
        },
      });
      if (overlap) {
        throw new BadRequestException({
          statusCode: 400,
          errorCode: 'ERR_OVERLAPPING_REQUEST',
          message: `Bạn đã có đơn ${overlap.requestType} trùng khoảng thời gian (${overlap.startDate
            .toISOString()
            .slice(0, 10)} → ${overlap.endDate.toISOString().slice(0, 10)}).`,
        });
      }
    }

    const approverId = dto.approverId || user.managerId || null;

    const created = await this.prisma.leaveRequest.create({
      data: {
        userId: dto.userId,
        approverId,
        requestType: dto.requestType,
        startDate,
        endDate,
        totalDays: requestedDays,
        overtimeHours: 0,
        reason: dto.reason,
        status: ApprovalStatusEnum.PENDING,
      },
      include: {
        user: true,
        approver: true,
      },
    });

    const slackNotified = await this.slackService.sendLeaveOrOtNotification({
      requestId: created.id,
      employeeName: user.fullName,
      employeeEmail: user.email,
      approverName: created.approver?.fullName || 'Line Manager',
      requestType: created.requestType,
      startDate: dto.startDate.slice(0, 10),
      endDate: dto.endDate.slice(0, 10),
      totalDays: requestedDays,
      reason: dto.reason,
      status: 'PENDING',
    });

    if (slackNotified) {
      await this.prisma.leaveRequest.update({
        where: { id: created.id },
        data: { slackNotified: true },
      });
    }

    return created;
  }

  async submitOvertimeRequest(dto: CreateOvertimeRequestDto) {
    const user = await this.prisma.user.findUnique({
      where: { id: dto.userId },
      include: { manager: true },
    });

    if (!user) {
      throw new NotFoundException(`Nhân viên ${dto.userId} không tồn tại.`);
    }

    const approverId = dto.approverId || user.managerId || null;

    const created = await this.prisma.leaveRequest.create({
      data: {
        userId: dto.userId,
        approverId,
        requestType: LeaveRequestTypeEnum.OVERTIME,
        startDate: new Date(dto.workDate),
        endDate: new Date(dto.workDate),
        totalDays: 0,
        overtimeHours: dto.overtimeHours,
        reason: dto.reason,
        status: ApprovalStatusEnum.PENDING,
      },
      include: {
        user: true,
        approver: true,
      },
    });

    await this.slackService.sendLeaveOrOtNotification({
      requestId: created.id,
      employeeName: user.fullName,
      employeeEmail: user.email,
      approverName: created.approver?.fullName || 'Line Manager',
      requestType: 'OVERTIME',
      startDate: dto.workDate.slice(0, 10),
      endDate: dto.workDate.slice(0, 10),
      totalDays: 0,
      overtimeHours: dto.overtimeHours,
      reason: dto.reason,
      status: 'PENDING',
    });

    return created;
  }

  async reviewRequest(requestId: string, dto: ApproveOrRejectRequestDto) {
    const existing = await this.prisma.leaveRequest.findUnique({
      where: { id: requestId },
      include: { user: true, approver: true },
    });

    if (!existing) {
      throw new NotFoundException(`Không tìm thấy đơn xin nghỉ/OT #${requestId}`);
    }

    const comment = (dto.approverComment || dto.reject_reason || '').trim();
    if (dto.status === ApprovalStatusEnum.REJECTED && !comment) {
      throw new BadRequestException({
        statusCode: 400,
        errorCode: 'ERR_REJECT_REASON_REQUIRED',
        message: 'Bắt buộc nhập lý do từ chối (reject_reason) khi từ chối đơn.',
      });
    }

    const updated = await this.prisma.leaveRequest.update({
      where: { id: requestId },
      data: {
        approverId: dto.approverId || existing.approverId,
        status: dto.status,
        approverComment: comment || null,
        approvedAt: new Date(),
      },
      include: {
        user: true,
        approver: true,
      },
    });

    const notified = await this.slackService.sendLeaveOrOtNotification({
      requestId: updated.id,
      employeeName: updated.user.fullName,
      employeeEmail: updated.user.email,
      approverName: updated.approver?.fullName || 'Line Manager',
      requestType: updated.requestType,
      startDate: updated.startDate.toISOString().slice(0, 10),
      endDate: updated.endDate.toISOString().slice(0, 10),
      totalDays: Number(updated.totalDays),
      overtimeHours: Number(updated.overtimeHours),
      reason: updated.reason,
      status: dto.status,
      approverComment: comment || undefined,
    });

    if (notified) {
      await this.prisma.leaveRequest.update({
        where: { id: requestId },
        data: { slackNotified: true },
      });
    }

    const balance = await this.getRemainingLeaveBalance(updated.userId);

    return {
      ...updated,
      remaining_leave_balance: balance.remainingDays,
    };
  }

  async listRequestsForManager(approverId?: string, status?: string) {
    const where: Record<string, any> = {};
    if (approverId) where.approverId = approverId;
    if (status) where.status = status;

    return this.prisma.leaveRequest.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      include: {
        user: {
          select: {
            id: true,
            employeeCode: true,
            fullName: true,
            email: true,
            department: true,
            jobTitle: true,
            annualLeaveQuota: true,
          },
        },
        approver: {
          select: {
            id: true,
            fullName: true,
            email: true,
          },
        },
      },
    });
  }
}
