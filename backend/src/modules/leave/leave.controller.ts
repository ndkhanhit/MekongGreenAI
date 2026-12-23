import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Param,
  Body,
  Query,
} from '@nestjs/common';
import { LeaveService } from './leave.service';
import {
  CreateLeaveRequestDto,
  CreateOvertimeRequestDto,
  ApproveOrRejectRequestDto,
  LeaveRequestTypeEnum,
} from './dto/leave-request.dto';

@Controller('api/v1')
export class LeaveController {
  constructor(private readonly leaveService: LeaveService) {}

  @Get('leave/balance/:userId')
  async getRemainingBalance(
    @Param('userId') userId: string,
    @Query('year') year?: string,
  ) {
    return this.leaveService.getRemainingLeaveBalance(
      userId,
      year ? Number(year) : undefined,
    );
  }

  @Get(['leave/requests', 'leaves'])
  async getRequests(
    @Query('approverId') approverId?: string,
    @Query('status') status?: string,
  ) {
    return this.leaveService.listRequestsForManager(approverId, status);
  }

  @Post('leave/requests')
  async createLeaveRequest(@Body() dto: CreateLeaveRequestDto) {
    return this.leaveService.submitLeaveRequest(dto);
  }

  /**
   * SRS v2.0 UC-05 Endpoint: [POST] /api/v1/leaves
   */
  @Post('leaves')
  async createLeaveV2(@Body() body: any) {
    const typeMap: Record<string, LeaveRequestTypeEnum> = {
      ANNUAL_LEAVE: LeaveRequestTypeEnum.ANNUAL_LEAVE,
      SICK_LEAVE: LeaveRequestTypeEnum.SICK_LEAVE,
      SICK: LeaveRequestTypeEnum.SICK_LEAVE,
      UNPAID_LEAVE: LeaveRequestTypeEnum.UNPAID_LEAVE,
      UNPAID: LeaveRequestTypeEnum.UNPAID_LEAVE,
      MATERNITY_LEAVE: LeaveRequestTypeEnum.MATERNITY_LEAVE,
      OVERTIME: LeaveRequestTypeEnum.OVERTIME,
      OT: LeaveRequestTypeEnum.OVERTIME,
      WFH: LeaveRequestTypeEnum.WFH,
    };

    const mappedType =
      typeMap[String(body.type || body.requestType || 'ANNUAL_LEAVE').toUpperCase()] ||
      LeaveRequestTypeEnum.ANNUAL_LEAVE;

    if (mappedType === LeaveRequestTypeEnum.OVERTIME) {
      return this.leaveService.submitOvertimeRequest({
        userId: body.userId || body.user_id,
        approverId: body.approverId || body.approver_id,
        workDate: body.workDate || body.start_datetime || body.startDate,
        overtimeHours: Number(body.overtimeHours || body.overtime_hours || 2),
        reason: body.reason,
      });
    }

    return this.leaveService.submitLeaveRequest({
      userId: body.userId || body.user_id,
      approverId: body.approverId || body.approver_id,
      requestType: mappedType,
      startDate: body.startDate || body.start_datetime,
      endDate: body.endDate || body.end_datetime,
      totalDays: body.totalDays,
      reason: body.reason,
    });
  }

  @Post('leave/overtime')
  async createOvertimeRequest(@Body() dto: CreateOvertimeRequestDto) {
    return this.leaveService.submitOvertimeRequest(dto);
  }

  @Put('leave/requests/:id/decision')
  async decideRequest(
    @Param('id') id: string,
    @Body() dto: ApproveOrRejectRequestDto,
  ) {
    return this.leaveService.reviewRequest(id, dto);
  }

  /**
   * SRS v2.0 UC-05 Endpoint: [PATCH] /api/v1/leaves/:id/approve
   */
  @Patch('leaves/:id/approve')
  async approveOrRejectV2(
    @Param('id') id: string,
    @Body() body: any,
  ) {
    return this.leaveService.reviewRequest(id, {
      approverId: body.approverId || body.approver_id,
      status: body.status || body.decision || 'APPROVED',
      approverComment: body.approverComment || body.reject_reason,
    });
  }
}
