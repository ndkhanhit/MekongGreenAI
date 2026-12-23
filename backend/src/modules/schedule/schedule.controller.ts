import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  Req,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { Request } from 'express';
import { PrismaService } from '../../common/database/prisma.service';
import { AllocationService } from './allocation.service';
import { BenchService } from './bench.service';
import { extractUserIdFromRequest } from '../../common/guards/roles.guard';

export class AssignProjectMemberDto {
  userId?: string;
  user_id?: string;
  projectRole?: string;
  project_role?: string;
  allocationPercentage?: number;
  allocation_percentage?: number;
  startDate?: string;
  start_date?: string;
  endDate?: string;
  end_date?: string;
  isBillable?: boolean;
  force_allocate?: boolean;
  forceAllocate?: boolean;
  notes?: string;
}

export class UpdateProjectMemberDto {
  projectRole?: string;
  allocationPercentage?: number;
  startDate?: string;
  endDate?: string;
  isBillable?: boolean;
  notes?: string;
}

@Controller('api/v1')
export class ScheduleController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly allocationService: AllocationService,
    private readonly benchService: BenchService,
  ) {}

  @Get('projects')
  async getAllProjectsWithSchedules() {
    return this.prisma.project.findMany({
      orderBy: { startDate: 'asc' },
      include: {
        manager: {
          select: { id: true, fullName: true, email: true },
        },
        schedules: {
          orderBy: { startDate: 'asc' },
          include: {
            user: {
              select: {
                id: true,
                employeeCode: true,
                fullName: true,
                email: true,
                department: true,
                jobTitle: true,
              },
            },
          },
        },
      },
    });
  }

  /**
   * Supports both /api/v1/projects/bench and SRS v2.0 /api/v1/schedule/bench
   */
  @Get(['projects/bench', 'schedule/bench'])
  async getBenchResources(
    @Query('date') date?: string,
    @Query('threshold') threshold?: string,
  ) {
    return this.benchService.getBenchResources(
      date,
      threshold ? Number(threshold) : 100,
    );
  }

  @Get('projects/allocation/check')
  async checkEngineerAllocation(
    @Query('userId') userId: string,
    @Query('startDate') startDate: string,
    @Query('endDate') endDate: string,
    @Query('additionalPercentage') additionalPercentage?: string,
  ) {
    return this.allocationService.calculateEngineerAllocation(
      userId,
      startDate,
      endDate,
      additionalPercentage ? Number(additionalPercentage) : 0,
    );
  }

  /**
   * [POST] /api/v1/projects/:id/members
   * SRS v2.0 UC-06:
   * - If total allocation > 100% and force_allocate !== true -> HTTP 409 Conflict (WARN_OVER_ALLOCATION + bench_candidates)
   * - If force_allocate === true -> Saves schedule with isOverAllocated = true and returns HTTP 201
   */
  @Post('projects/:id/members')
  async assignMemberToProject(
    @Req() req: Request,
    @Param('id') projectId: string,
    @Body() dto: AssignProjectMemberDto,
  ) {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
    });

    if (!project) {
      throw new NotFoundException(`Project with ID ${projectId} not found`);
    }

    const userId = dto.userId || dto.user_id || '';
    const startDate = dto.startDate || dto.start_date || '';
    const endDate = dto.endDate || dto.end_date || '';
    const allocationPercentage = Number(
      dto.allocationPercentage ?? dto.allocation_percentage ?? 50,
    );
    const forceAllocate = Boolean(dto.force_allocate ?? dto.forceAllocate ?? false);
    const actorId = extractUserIdFromRequest(req);

    const evaluation = await this.allocationService.calculateEngineerAllocation(
      userId,
      startDate,
      endDate,
      allocationPercentage,
    );

    // SRS UC-06 Exception E1: Over-allocation warning HTTP 409 unless PM/C-level sets force_allocate=true
    if (evaluation.isOverAllocated && !forceAllocate) {
      const benchCandidates = await this.benchService.getBenchResources(startDate, 100);
      throw new ConflictException({
        statusCode: 409,
        errorCode: 'WARN_OVER_ALLOCATION',
        message: `CẢNH BÁO OVER-ALLOCATION: Tổng phân bổ đạt ${evaluation.totalAllocationPercentage}% (vượt +${evaluation.overAllocatedByPercentage}% so với 100% bandwidth). Bật force_allocate=true để ghi đè hoặc chọn kỹ sư rảnh từ Bench List.`,
        current_total_pct: evaluation.totalAllocationPercentage,
        allocationEvaluation: evaluation,
        bench_candidates: benchCandidates.slice(0, 5),
      });
    }

    const schedule = await this.prisma.projectSchedule.create({
      data: {
        projectId,
        userId,
        projectRole: dto.projectRole || dto.project_role || 'Software Engineer',
        allocationPercentage,
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        isBillable: dto.isBillable ?? true,
        isOverAllocated: evaluation.isOverAllocated,
        createdBy: actorId || null,
        notes: dto.notes,
      },
      include: {
        user: {
          select: {
            id: true,
            employeeCode: true,
            fullName: true,
            email: true,
            department: true,
            jobTitle: true,
          },
        },
        project: {
          select: { id: true, code: true, name: true },
        },
      },
    });

    return {
      schedule,
      allocationEvaluation: evaluation,
      overAllocationWarning: evaluation.isOverAllocated
        ? `OVER_ALLOCATED (Force Override): Kỹ sư ${schedule.user.fullName} đang bị phân bổ ${evaluation.totalAllocationPercentage}% (vượt ${evaluation.overAllocatedByPercentage}%).`
        : null,
    };
  }

  @Put('projects/:id/members/:scheduleId')
  async updateProjectMemberSchedule(
    @Param('id') projectId: string,
    @Param('scheduleId') scheduleId: string,
    @Body() dto: UpdateProjectMemberDto,
  ) {
    const existing = await this.prisma.projectSchedule.findFirst({
      where: { id: scheduleId, projectId },
    });

    if (!existing) {
      throw new NotFoundException(
        `Schedule ${scheduleId} in project ${projectId} not found`,
      );
    }

    const nextStart = dto.startDate || existing.startDate.toISOString().slice(0, 10);
    const nextEnd = dto.endDate || existing.endDate.toISOString().slice(0, 10);
    const nextAlloc =
      dto.allocationPercentage ?? existing.allocationPercentage;

    const evaluation = await this.allocationService.calculateEngineerAllocation(
      existing.userId,
      nextStart,
      nextEnd,
      nextAlloc,
      scheduleId,
    );

    const updated = await this.prisma.projectSchedule.update({
      where: { id: scheduleId },
      data: {
        projectRole: dto.projectRole,
        allocationPercentage: dto.allocationPercentage,
        startDate: dto.startDate ? new Date(dto.startDate) : undefined,
        endDate: dto.endDate ? new Date(dto.endDate) : undefined,
        isBillable: dto.isBillable,
        isOverAllocated: evaluation.isOverAllocated,
        notes: dto.notes,
      },
      include: {
        user: true,
        project: true,
      },
    });

    return {
      schedule: updated,
      allocationEvaluation: evaluation,
      overAllocationWarning: evaluation.isOverAllocated
        ? `CẢNH BÁO OVER-ALLOCATION: Tổng phân bổ đạt ${evaluation.totalAllocationPercentage}% (> 100%).`
        : null,
    };
  }

  @Delete('projects/:id/members/:scheduleId')
  async removeMemberFromProject(
    @Param('id') projectId: string,
    @Param('scheduleId') scheduleId: string,
  ) {
    const existing = await this.prisma.projectSchedule.findFirst({
      where: { id: scheduleId, projectId },
    });

    if (!existing) {
      throw new NotFoundException(`Schedule ${scheduleId} not found`);
    }

    await this.prisma.projectSchedule.delete({
      where: { id: scheduleId },
    });

    return {
      deleted: true,
      scheduleId,
    };
  }
}
