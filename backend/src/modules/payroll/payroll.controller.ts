import {
  Controller,
  Get,
  Post,
  Put,
  Query,
  Body,
  Req,
  Res,
  Headers,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { PrismaService } from '../../common/database/prisma.service';
import {
  PayrollEngineService,
  TaxConfigParameters,
} from './payroll-engine.service';
import { PayslipService } from './payslip.service';
import {
  extractRequestIp,
  extractUserIdFromRequest,
} from '../../common/guards/roles.guard';

const DEFAULT_DEMO_USER_ID = '00000000-0000-0000-0000-000000000001';

@Controller('api/v1/payroll')
export class PayrollController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly payrollEngineService: PayrollEngineService,
    private readonly payslipService: PayslipService,
  ) {}

  @Get('slips')
  async getMonthlyPayrollSlips(
    @Query('month') monthStr?: string,
    @Query('year') yearStr?: string,
    @Query('department') department?: string,
  ) {
    const now = new Date();
    const month = monthStr ? Number(monthStr) : now.getMonth() + 1;
    const year = yearStr ? Number(yearStr) : now.getFullYear();

    const existingCount = await this.prisma.payrollSlip.count({
      where: { month, year },
    });

    if (existingCount === 0) {
      await this.payrollEngineService.generateMonthlyPayroll(month, year, {
        autoApprove: false,
      });
    }

    const slips = await this.prisma.payrollSlip.findMany({
      where: {
        month,
        year,
        ...(department
          ? {
              user: {
                department: { contains: department, mode: 'insensitive' },
              },
            }
          : {}),
      },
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
            dependentsCount: true,
          },
        },
      },
    });

    const summary = slips.reduce(
      (acc, slip) => {
        acc.totalEmployees += 1;
        acc.totalGrossSalary += Number(slip.grossSalary);
        acc.totalInsurance += Number(slip.totalInsurance);
        acc.totalPersonalIncomeTax += Number(slip.personalIncomeTax);
        acc.totalNetSalary += Number(slip.netSalary);
        if (slip.incompleteAttendance) acc.warningCount += 1;
        if (slip.status === 'APPROVED' || slip.status === 'PAID') {
          acc.isLocked = true;
        }
        return acc;
      },
      {
        month,
        year,
        totalEmployees: 0,
        totalGrossSalary: 0,
        totalInsurance: 0,
        totalPersonalIncomeTax: 0,
        totalNetSalary: 0,
        warningCount: 0,
        isLocked: false,
      },
    );

    return {
      summary,
      data: slips,
    };
  }

  @Post('run')
  async runMonthlyPayrollBatch(
    @Req() req: Request,
    @Body() body: { month?: number; year?: number; autoApprove?: boolean },
  ) {
    const now = new Date();
    const month = Number(body?.month) || now.getMonth() + 1;
    const year = Number(body?.year) || now.getFullYear();
    const actorId = extractUserIdFromRequest(req) || undefined;
    const ipAddress = extractRequestIp(req);

    const slips = await this.payrollEngineService.generateMonthlyPayroll(month, year, {
      autoApprove: Boolean(body?.autoApprove),
      actorId,
      ipAddress,
    });

    const warningCount = slips.filter((s) => s.incompleteAttendance).length;

    return {
      month,
      year,
      generatedCount: slips.length,
      warningCount,
      data: slips,
    };
  }

  /**
   * SRS v2.0 UC-07: [POST] /api/v1/payroll/approve
   * Approves and locks the monthly payroll period (DRAFT -> APPROVED).
   */
  @Post('approve')
  @HttpCode(HttpStatus.OK)
  async approveMonthlyPayroll(
    @Req() req: Request,
    @Body() body: { month?: number; year?: number },
  ) {
    const now = new Date();
    const month = Number(body?.month) || now.getMonth() + 1;
    const year = Number(body?.year) || now.getFullYear();
    const actorId = extractUserIdFromRequest(req) || undefined;
    const ipAddress = extractRequestIp(req);

    return this.payrollEngineService.approveMonthlyPayroll(
      month,
      year,
      actorId,
      ipAddress,
    );
  }

  @Get(['tax-config', 'config'])
  async getTaxConfig() {
    return this.payrollEngineService.getActiveTaxConfig();
  }

  @Put(['tax-config', 'config'])
  async updateTaxConfig(
    @Req() req: Request,
    @Body() dto: Partial<TaxConfigParameters> & { effectiveYear?: number },
  ) {
    const actorId = extractUserIdFromRequest(req) || undefined;
    const ipAddress = extractRequestIp(req);
    return this.payrollEngineService.updateTaxConfig(dto, actorId, ipAddress);
  }

  @Get('my-payslip')
  async getMyPayslipSummary(
    @Req() req: Request,
    @Query('userId') queryUserId?: string,
    @Query('month') monthStr?: string,
    @Query('year') yearStr?: string,
    @Headers('x-user-id') headerUserId?: string,
  ) {
    const now = new Date();
    const month = monthStr ? Number(monthStr) : now.getMonth() + 1;
    const year = yearStr ? Number(yearStr) : now.getFullYear();
    // SRS UC-08 IDOR Protection: Prioritize JWT sub over query param if JWT is supplied
    const jwtUserId = extractUserIdFromRequest(req);
    const userId = jwtUserId || queryUserId || headerUserId || DEFAULT_DEMO_USER_ID;

    return this.payslipService.getOrCreateEmployeePayslip(userId, month, year, false);
  }

  @Get('my-payslip/download')
  async downloadMyEncryptedPayslipPdf(
    @Req() req: Request,
    @Res() res: Response,
    @Query('userId') queryUserId?: string,
    @Query('month') monthStr?: string,
    @Query('year') yearStr?: string,
    @Headers('x-user-id') headerUserId?: string,
  ) {
    const now = new Date();
    const month = monthStr ? Number(monthStr) : now.getMonth() + 1;
    const year = yearStr ? Number(yearStr) : now.getFullYear();
    const jwtUserId = extractUserIdFromRequest(req);
    const userId = jwtUserId || queryUserId || headerUserId || DEFAULT_DEMO_USER_ID;

    const { stream, filename, passwordHint } =
      await this.payslipService.createEncryptedPayslipStream(userId, month, year);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${encodeURIComponent(filename)}"`,
    );
    res.setHeader('X-PDF-Password-Hint', encodeURIComponent(passwordHint));

    stream.pipe(res);
  }
}
