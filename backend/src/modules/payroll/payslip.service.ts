import { Injectable, NotFoundException } from '@nestjs/common';
import { Readable } from 'stream';
import { PrismaService } from '../../common/database/prisma.service';
import { PdfGeneratorUtil } from '../../common/utils/pdf-generator.util';
import { PayrollEngineService } from './payroll-engine.service';

@Injectable()
export class PayslipService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly payrollEngine: PayrollEngineService,
  ) {}

  public resolveDefaultPdfPassword(user: {
    nationalId?: string | null;
    dateOfBirth?: Date | string | null;
    employeeCode: string;
  }): { password: string; hint: string } {
    if (user.nationalId && user.nationalId.trim().length > 0) {
      return {
        password: user.nationalId.trim(),
        hint: 'Số CCCD/CMND của bạn',
      };
    }

    if (user.dateOfBirth) {
      const dob = new Date(user.dateOfBirth);
      if (!Number.isNaN(dob.getTime())) {
        const dd = String(dob.getUTCDate()).padStart(2, '0');
        const mm = String(dob.getUTCMonth() + 1).padStart(2, '0');
        const yyyy = String(dob.getUTCFullYear());
        return {
          password: `${dd}${mm}${yyyy}`,
          hint: 'Ngày sinh định dạng DDMMYYYY',
        };
      }
    }

    return {
      password: user.employeeCode,
      hint: 'Mã nhân viên (Employee Code)',
    };
  }

  async getOrCreateEmployeePayslip(
    userId: string,
    month: number,
    year: number,
    requirePublished = false,
  ) {
    let slip = await this.prisma.payrollSlip.findUnique({
      where: {
        userId_month_year: {
          userId,
          month,
          year,
        },
      },
      include: {
        user: true,
      },
    });

    if (!slip && !requirePublished) {
      await this.payrollEngine.generateMonthlyPayroll(month, year, {
        autoApprove: true,
      });
      slip = await this.prisma.payrollSlip.findUnique({
        where: {
          userId_month_year: {
            userId,
            month,
            year,
          },
        },
        include: {
          user: true,
        },
      });
    }

    if (!slip) {
      throw new NotFoundException({
        statusCode: 404,
        errorCode: 'ERR_PAYSLIP_NOT_PUBLISHED',
        message: `Phiếu lương tháng ${month}/${year} chưa được phát hành.`,
      });
    }

    if (
      requirePublished &&
      !['APPROVED', 'PAID', 'CONFIRMED'].includes(String(slip.status))
    ) {
      throw new NotFoundException({
        statusCode: 404,
        errorCode: 'ERR_PAYSLIP_NOT_PUBLISHED',
        message: `Phiếu lương tháng ${month}/${year} đang ở trạng thái ${slip.status} và chưa được HR chốt phát hành (APPROVED/PAID).`,
      });
    }

    const { hint } = this.resolveDefaultPdfPassword(slip.user);

    return {
      ...slip,
      pdfPasswordHint: hint,
    };
  }

  async createEncryptedPayslipStream(
    userId: string,
    month: number,
    year: number,
  ): Promise<{
    stream: Readable;
    filename: string;
    passwordHint: string;
  }> {
    // SRS UC-08 E1: Only published (APPROVED / PAID / CONFIRMED) slips can be downloaded
    const slip = await this.getOrCreateEmployeePayslip(userId, month, year, true);
    const { password, hint } = this.resolveDefaultPdfPassword(slip.user);

    const stream = PdfGeneratorUtil.createPayslipPdfStream({
      month: slip.month,
      year: slip.year,
      employeeCode: slip.user.employeeCode,
      fullName: slip.user.fullName,
      email: slip.user.email,
      department: slip.user.department,
      jobTitle: slip.user.jobTitle || 'Staff',
      workingDays: Number(slip.workingDays),
      standardWorkingDays: slip.standardWorkingDays,
      baseSalary: Number(slip.baseSalary),
      allowances: Number(slip.allowances),
      overtimeHours: Number(slip.overtimeHours),
      overtimePay: Number(slip.overtimePay),
      grossSalary: Number(slip.grossSalary),
      bhxhAmount: Number(slip.bhxhAmount),
      bhytAmount: Number(slip.bhytAmount),
      bhtnAmount: Number(slip.bhtnAmount),
      totalInsurance: Number(slip.totalInsurance),
      personalDeduction: Number(slip.personalDeduction),
      dependentDeduction: Number(slip.dependentDeduction),
      taxableIncome: Number(slip.taxableIncome),
      personalIncomeTax: Number(slip.personalIncomeTax),
      netSalary: Number(slip.netSalary),
      userPassword: password,
    });

    const filename = `Payslip_${slip.user.employeeCode}_${year}_${String(month).padStart(2, '0')}.pdf`;

    return {
      stream,
      filename,
      passwordHint: hint,
    };
  }
}
