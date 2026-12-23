import { Injectable, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service';

export interface AllocationEvaluationResult {
  userId: string;
  startDate: string;
  endDate: string;
  currentAllocationPercentage: number;
  additionalAllocationPercentage: number;
  totalAllocationPercentage: number;
  availableBandwidthPercentage: number;
  isOverAllocated: boolean;
  overAllocatedByPercentage: number;
  overlappingSchedules: Array<{
    scheduleId: string;
    projectId: string;
    projectCode: string;
    projectName: string;
    projectRole: string;
    allocationPercentage: number;
    startDate: string;
    endDate: string;
  }>;
}

@Injectable()
export class AllocationService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Computes total allocation_percentage of an engineer across overlapping project assignments
   * within [startDate, endDate], and evaluates over-allocation (> 100%).
   */
  async calculateEngineerAllocation(
    userId: string,
    startDateStr: string,
    endDateStr: string,
    additionalPercentage = 0,
    excludeScheduleId?: string,
  ): Promise<AllocationEvaluationResult> {
    const startDate = new Date(startDateStr);
    const endDate = new Date(endDateStr);

    if (
      Number.isNaN(startDate.getTime()) ||
      Number.isNaN(endDate.getTime()) ||
      endDate < startDate
    ) {
      throw new BadRequestException('Khoảng thời gian tính toán phân bổ không hợp lệ.');
    }

    const where: Record<string, any> = {
      userId,
      startDate: { lte: endDate },
      endDate: { gte: startDate },
    };

    if (excludeScheduleId) {
      where.id = { not: excludeScheduleId };
    }

    const overlapping = await this.prisma.projectSchedule.findMany({
      where,
      include: {
        project: {
          select: {
            id: true,
            code: true,
            name: true,
            status: true,
          },
        },
      },
      orderBy: { startDate: 'asc' },
    });

    const activeOverlapping = overlapping.filter(
      (item) => item.project.status !== 'CANCELLED' && item.project.status !== 'COMPLETED',
    );

    const currentAllocationPercentage = activeOverlapping.reduce(
      (sum, item) => sum + Number(item.allocationPercentage),
      0,
    );

    const totalAllocationPercentage =
      currentAllocationPercentage + Number(additionalPercentage);
    const isOverAllocated = totalAllocationPercentage > 100;
    const overAllocatedByPercentage = Math.max(0, totalAllocationPercentage - 100);
    const availableBandwidthPercentage = Math.max(0, 100 - currentAllocationPercentage);

    return {
      userId,
      startDate: startDate.toISOString().slice(0, 10),
      endDate: endDate.toISOString().slice(0, 10),
      currentAllocationPercentage,
      additionalAllocationPercentage: Number(additionalPercentage),
      totalAllocationPercentage,
      availableBandwidthPercentage,
      isOverAllocated,
      overAllocatedByPercentage,
      overlappingSchedules: activeOverlapping.map((s) => ({
        scheduleId: s.id,
        projectId: s.projectId,
        projectCode: s.project.code,
        projectName: s.project.name,
        projectRole: s.projectRole,
        allocationPercentage: s.allocationPercentage,
        startDate: s.startDate.toISOString().slice(0, 10),
        endDate: s.endDate.toISOString().slice(0, 10),
      })),
    };
  }
}
