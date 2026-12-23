import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service';

export interface BenchResourceItem {
  userId: string;
  employeeCode: string;
  fullName: string;
  email: string;
  department: string;
  jobTitle: string;
  currentAllocationPercentage: number;
  availableCapacityPercentage: number;
  benchStatus: 'FULL_BENCH' | 'PARTIAL_BENCH';
  activeProjects: Array<{
    projectId: string;
    projectCode: string;
    projectName: string;
    allocationPercentage: number;
    endDate: string;
  }>;
}

@Injectable()
export class BenchService {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Returns list of idle or partially available resources (Bench List)
   * whose total allocation_percentage is below threshold (default 100%).
   */
  async getBenchResources(
    referenceDateStr?: string,
    maxAllocationThreshold = 100,
  ): Promise<BenchResourceItem[]> {
    const refDate = referenceDateStr ? new Date(referenceDateStr) : new Date();

    const activeUsers = await this.prisma.user.findMany({
      where: { status: 'ACTIVE' },
      include: {
        schedules: {
          where: {
            startDate: { lte: refDate },
            endDate: { gte: refDate },
          },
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
        },
      },
      orderBy: { fullName: 'asc' },
    });

    const benchList: BenchResourceItem[] = [];

    for (const user of activeUsers) {
      const validSchedules = user.schedules.filter(
        (s) => s.project.status === 'ACTIVE' || s.project.status === 'PLANNING',
      );

      const currentAllocationPercentage = validSchedules.reduce(
        (sum, s) => sum + Number(s.allocationPercentage),
        0,
      );

      if (currentAllocationPercentage < maxAllocationThreshold) {
        const availableCapacityPercentage = Math.max(
          0,
          100 - currentAllocationPercentage,
        );

        benchList.push({
          userId: user.id,
          employeeCode: user.employeeCode,
          fullName: user.fullName,
          email: user.email,
          department: user.department,
          jobTitle: user.jobTitle || 'Engineer',
          currentAllocationPercentage,
          availableCapacityPercentage,
          benchStatus:
            currentAllocationPercentage === 0 ? 'FULL_BENCH' : 'PARTIAL_BENCH',
          activeProjects: validSchedules.map((s) => ({
            projectId: s.projectId,
            projectCode: s.project.code,
            projectName: s.project.name,
            allocationPercentage: s.allocationPercentage,
            endDate: s.endDate.toISOString().slice(0, 10),
          })),
        });
      }
    }

    return benchList.sort(
      (a, b) => a.currentAllocationPercentage - b.currentAllocationPercentage,
    );
  }
}
