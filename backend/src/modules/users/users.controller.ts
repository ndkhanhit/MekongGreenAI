import {
  Controller,
  Get,
  Headers,
  Query,
  Req,
  NotFoundException,
} from '@nestjs/common';
import { Request } from 'express';
import { PrismaService } from '../../common/database/prisma.service';
import { OrgChartService } from './org-chart.service';

@Controller('api/v1/users')
export class UsersController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly orgChartService: OrgChartService,
  ) {}

  private extractUserIdFromBearer(authHeader?: string): string | null {
    if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
    try {
      const token = authHeader.slice(7).trim();
      const parts = token.split('.');
      if (parts.length !== 3) return null;
      const payload = JSON.parse(
        Buffer.from(parts[1], 'base64url').toString('utf-8'),
      );
      return payload.sub || payload.id || null;
    } catch {
      return null;
    }
  }

  /**
   * [GET] /api/v1/users/me
   * Returns profile, borrowed IT assets, bound WebAuthn attendance device, and remaining annual leave.
   */
  @Get('me')
  async getMyProfile(
    @Req() req: Request,
    @Query('userId') queryUserId?: string,
    @Headers('x-user-id') headerUserId?: string,
    @Headers('authorization') authHeader?: string,
  ) {
    const authUser = (req as any).user;
    const tokenUserId = this.extractUserIdFromBearer(authHeader);
    const userId =
      queryUserId || authUser?.id || authUser?.sub || headerUserId || tokenUserId;

    const includeSpec = {
      devices: {
        where: { status: 'BORROWED' },
        orderBy: { assignedDate: 'desc' as const },
      },
      userDevices: {
        where: { status: 'ACTIVE' as const },
        orderBy: { registeredAt: 'desc' as const },
        take: 1,
      },
      contracts: {
        where: { status: 'ACTIVE' as const },
        orderBy: { startDate: 'desc' as const },
        take: 1,
      },
      manager: {
        select: {
          id: true,
          employeeCode: true,
          fullName: true,
          email: true,
          jobTitle: true,
          department: true,
        },
      },
    };

    let user = userId
      ? await this.prisma.user.findUnique({
          where: { id: userId },
          include: includeSpec,
        })
      : null;

    if (!user) {
      user = await this.prisma.user.findFirst({
        where: { status: 'ACTIVE' },
        orderBy: { employeeCode: 'asc' },
        include: includeSpec,
      });
    }

    if (!user) {
      throw new NotFoundException('Employee profile not found');
    }

    return {
      id: user.id,
      employeeCode: user.employeeCode,
      email: user.email,
      fullName: user.fullName,
      avatarUrl: user.avatarUrl,
      phone: user.phone,
      dateOfBirth: user.dateOfBirth,
      nationalId: user.nationalId,
      role: user.role,
      department: user.department,
      jobTitle: user.jobTitle,
      annualLeaveQuota: Number(user.annualLeaveQuota),
      dependentsCount: user.dependentsCount,
      status: user.status,
      manager: user.manager,
      activeContract: user.contracts[0] || null,
      borrowedDevices: user.devices,
      boundAttendanceDevice: user.userDevices[0] || null,
    };
  }

  /**
   * [GET] /api/v1/users/org-chart
   * Returns hierarchical tree data and React Flow graph nodes/edges for Org Chart.
   */
  @Get('org-chart')
  async getOrgChart(@Query('department_filter') departmentFilter?: string) {
    return this.orgChartService.generateOrgChartTree(departmentFilter);
  }
}
