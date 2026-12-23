import { Injectable, ConflictException, Logger } from '@nestjs/common';
import { PrismaService } from '../../common/database/prisma.service';
import { AuditLogService } from '../../common/audit/audit-log.service';
import { CryptoUtil } from '../../common/utils/crypto.util';

export interface TaxConfigParameters {
  personalDeduction: number;
  dependentDeduction: number;
  bhxhRate: number;
  bhytRate: number;
  bhtnRate: number;
  maxInsuranceSalary: number;
  overtimeMultiplierWeekday: number;
  overtimeMultiplierWeekend?: number;
  overtimeMultiplierHoliday?: number;
  standardWorkingDays: number;
}

export interface GrossToNetInput {
  baseSalary: number;
  allowances?: number;
  probationRate?: number;
  workingDays: number;
  standardWorkingDays?: number;
  overtimeHours?: number;
  dependentsCount?: number;
  insuranceSalaryBase?: number;
  taxConfig?: Partial<TaxConfigParameters>;
}

export interface GrossToNetBreakdown {
  workingDays: number;
  standardWorkingDays: number;
  baseSalary: number;
  proratedBaseSalary: number;
  allowances: number;
  overtimeHours: number;
  overtimePay: number;
  grossSalary: number;
  bhxhAmount: number;
  bhytAmount: number;
  bhtnAmount: number;
  totalInsurance: number;
  personalDeduction: number;
  dependentDeduction: number;
  taxableIncome: number;
  personalIncomeTax: number;
  netSalary: number;
}

@Injectable()
export class PayrollEngineService {
  private readonly logger = new Logger(PayrollEngineService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AuditLogService,
  ) {}

  public calculateProgressivePit(taxableIncome: number): number {
    if (taxableIncome <= 0) return 0;

    const brackets = [
      { limit: 5_000_000, rate: 0.05 },
      { limit: 10_000_000, rate: 0.1 },
      { limit: 18_000_000, rate: 0.15 },
      { limit: 32_000_000, rate: 0.2 },
      { limit: 52_000_000, rate: 0.25 },
      { limit: 80_000_000, rate: 0.3 },
      { limit: Infinity, rate: 0.35 },
    ];

    let tax = 0;
    let previousLimit = 0;

    for (const bracket of brackets) {
      if (taxableIncome > previousLimit) {
        const taxableInBracket =
          Math.min(taxableIncome, bracket.limit) - previousLimit;
        tax += taxableInBracket * bracket.rate;
        previousLimit = bracket.limit;
      } else {
        break;
      }
    }

    return Math.round(tax);
  }

  public calculateGrossToNet(input: GrossToNetInput): GrossToNetBreakdown {
    const standardDays =
      input.standardWorkingDays ??
      input.taxConfig?.standardWorkingDays ??
      Number(process.env.STANDARD_WORKING_DAYS || 22);

    const personalDeduction =
      input.taxConfig?.personalDeduction ??
      Number(process.env.PERSONAL_DEDUCTION || 11_000_000);
    const dependentDeductionUnit =
      input.taxConfig?.dependentDeduction ??
      Number(process.env.DEPENDENT_DEDUCTION || 4_400_000);
    const bhxhRate =
      input.taxConfig?.bhxhRate ?? Number(process.env.BHXH_RATE || 0.08);
    const bhytRate =
      input.taxConfig?.bhytRate ?? Number(process.env.BHYT_RATE || 0.015);
    const bhtnRate =
      input.taxConfig?.bhtnRate ?? Number(process.env.BHTN_RATE || 0.01);
    const maxInsuranceSalary =
      input.taxConfig?.maxInsuranceSalary ?? 46_800_000;
    const otMultiplier = input.taxConfig?.overtimeMultiplierWeekday ?? 1.5;

    const probationFactor = (input.probationRate ?? 100) / 100;
    const effectiveBase = input.baseSalary * probationFactor;
    const proratedBaseSalary = Math.round(
      (effectiveBase * input.workingDays) / Math.max(1, standardDays),
    );
    const allowances = Math.round(input.allowances ?? 0);

    const hourlyRate = effectiveBase / (Math.max(1, standardDays) * 8);
    const overtimeHours = Number(input.overtimeHours ?? 0);
    const overtimePay = Math.round(hourlyRate * overtimeHours * otMultiplier);

    const grossSalary = proratedBaseSalary + allowances + overtimePay;

    const insuranceBase = Math.min(
      input.insuranceSalaryBase ?? input.baseSalary,
      maxInsuranceSalary,
    );
    const bhxhAmount = Math.round(insuranceBase * bhxhRate);
    const bhytAmount = Math.round(insuranceBase * bhytRate);
    const bhtnAmount = Math.round(insuranceBase * bhtnRate);
    const totalInsurance = bhxhAmount + bhytAmount + bhtnAmount;

    const dependentDeduction =
      (input.dependentsCount ?? 0) * dependentDeductionUnit;

    const taxableIncome = Math.max(
      0,
      grossSalary - totalInsurance - personalDeduction - dependentDeduction,
    );
    const personalIncomeTax = this.calculateProgressivePit(taxableIncome);
    const netSalary = Math.max(
      0,
      grossSalary - totalInsurance - personalIncomeTax,
    );

    return {
      workingDays: input.workingDays,
      standardWorkingDays: standardDays,
      baseSalary: input.baseSalary,
      proratedBaseSalary,
      allowances,
      overtimeHours,
      overtimePay,
      grossSalary,
      bhxhAmount,
      bhytAmount,
      bhtnAmount,
      totalInsurance,
      personalDeduction,
      dependentDeduction,
      taxableIncome,
      personalIncomeTax,
      netSalary,
    };
  }

  async getActiveTaxConfig(): Promise<TaxConfigParameters> {
    const config = await this.prisma.taxConfig.findFirst({
      where: { isActive: true },
      orderBy: { effectiveYear: 'desc' },
    });

    if (!config) {
      return {
        personalDeduction: 11_000_000,
        dependentDeduction: 4_400_000,
        bhxhRate: 0.08,
        bhytRate: 0.015,
        bhtnRate: 0.01,
        maxInsuranceSalary: 46_800_000,
        overtimeMultiplierWeekday: 1.5,
        overtimeMultiplierWeekend: 2.0,
        overtimeMultiplierHoliday: 3.0,
        standardWorkingDays: 22,
      };
    }

    return {
      personalDeduction: Number(config.personalDeduction),
      dependentDeduction: Number(config.dependentDeduction),
      bhxhRate: Number(config.bhxhRate),
      bhytRate: Number(config.bhytRate),
      bhtnRate: Number(config.bhtnRate),
      maxInsuranceSalary: Number(config.maxInsuranceSalary),
      overtimeMultiplierWeekday: Number(config.overtimeMultiplierWeekday),
      overtimeMultiplierWeekend: Number(config.overtimeMultiplierWeekend),
      overtimeMultiplierHoliday: Number(config.overtimeMultiplierHoliday),
      standardWorkingDays: config.standardWorkingDays,
    };
  }

  async updateTaxConfig(
    dto: Partial<TaxConfigParameters> & { effectiveYear?: number },
    actorId?: string,
    ipAddress?: string,
  ) {
    const year = dto.effectiveYear || new Date().getFullYear();
    const updated = await this.prisma.taxConfig.upsert({
      where: { effectiveYear: year },
      update: {
        personalDeduction: dto.personalDeduction,
        dependentDeduction: dto.dependentDeduction,
        bhxhRate: dto.bhxhRate,
        bhytRate: dto.bhytRate,
        bhtnRate: dto.bhtnRate,
        maxInsuranceSalary: dto.maxInsuranceSalary,
        overtimeMultiplierWeekday: dto.overtimeMultiplierWeekday,
        overtimeMultiplierWeekend: dto.overtimeMultiplierWeekend,
        overtimeMultiplierHoliday: dto.overtimeMultiplierHoliday,
        standardWorkingDays: dto.standardWorkingDays,
        isActive: true,
      },
      create: {
        effectiveYear: year,
        personalDeduction: dto.personalDeduction ?? 11_000_000,
        dependentDeduction: dto.dependentDeduction ?? 4_400_000,
        bhxhRate: dto.bhxhRate ?? 0.08,
        bhytRate: dto.bhytRate ?? 0.015,
        bhtnRate: dto.bhtnRate ?? 0.01,
        maxInsuranceSalary: dto.maxInsuranceSalary ?? 46_800_000,
        overtimeMultiplierWeekday: dto.overtimeMultiplierWeekday ?? 1.5,
        overtimeMultiplierWeekend: dto.overtimeMultiplierWeekend ?? 2.0,
        overtimeMultiplierHoliday: dto.overtimeMultiplierHoliday ?? 3.0,
        standardWorkingDays: dto.standardWorkingDays ?? 22,
        isActive: true,
      },
    });

    await this.auditLog.record({
      actorId: actorId || null,
      action: 'PAYROLL_TAX_CONFIG_UPDATED',
      resourceType: 'tax_configs',
      resourceId: updated.id,
      details: dto as Record<string, any>,
      ipAddress,
    });

    return updated;
  }

  /**
   * SRS v2.0 UC-07:
   * - Blocks overwriting an already APPROVED/PAID period (HTTP 409 ERR_PAYROLL_LOCKED)
   * - Aggregates Attendance_Records.total_working_hours & flags incomplete_attendance if missing check_out_time
   * - Encrypts gross_salary & net_salary using AES-256-GCM
   * - Saves slips as DRAFT (or autoApprove=true for quick bootstrap)
   */
  async generateMonthlyPayroll(
    month: number,
    year: number,
    options?: { autoApprove?: boolean; actorId?: string; ipAddress?: string },
  ) {
    const lockedCount = await this.prisma.payrollSlip.count({
      where: {
        month,
        year,
        status: { in: ['APPROVED', 'PAID'] },
      },
    });

    if (lockedCount > 0) {
      throw new ConflictException({
        statusCode: 409,
        errorCode: 'ERR_PAYROLL_LOCKED',
        message: `Kỳ lương tháng ${month}/${year} đã được chốt và khóa sổ (APPROVED/PAID). Không thể ghi đè trực tiếp.`,
      });
    }

    const taxConfig = await this.getActiveTaxConfig();
    const startOfMonth = new Date(Date.UTC(year, month - 1, 1));
    const endOfMonth = new Date(Date.UTC(year, month, 0, 23, 59, 59));

    const employees = await this.prisma.user.findMany({
      where: { status: 'ACTIVE' },
      include: {
        contracts: {
          where: { status: 'ACTIVE' },
          orderBy: { startDate: 'desc' },
          take: 1,
        },
        attendances: {
          where: {
            workDate: { gte: startOfMonth, lte: endOfMonth },
          },
        },
        leaveRequests: {
          where: {
            status: 'APPROVED',
            startDate: { lte: endOfMonth },
            endDate: { gte: startOfMonth },
          },
        },
      },
    });

    const generatedSlips: any[] = [];
    const targetStatus = options?.autoApprove ? 'APPROVED' : 'DRAFT';

    for (const emp of employees) {
      const activeContract = emp.contracts[0];
      if (!activeContract) continue;

      const hasIncompleteAttendance = emp.attendances.some(
        (a) => a.checkInTime != null && a.checkOutTime == null,
      );

      // Aggregate actual working days from Attendance_Records (total_working_hours / 8) + paid leaves
      const totalLoggedHours = emp.attendances.reduce((sum, a) => {
        const hrs =
          Number(a.totalWorkingHours) > 0
            ? Number(a.totalWorkingHours)
            : Number(a.workingHours);
        return sum + hrs;
      }, 0);

      const attendanceDays =
        emp.attendances.length > 0
          ? Math.max(emp.attendances.length, Math.round((totalLoggedHours / 8) * 10) / 10)
          : 0;

      const paidLeaveDays = emp.leaveRequests
        .filter((l) => l.requestType === 'ANNUAL_LEAVE')
        .reduce((sum, l) => sum + Number(l.totalDays), 0);

      const workingDays =
        attendanceDays > 0
          ? Math.min(taxConfig.standardWorkingDays, attendanceDays + paidLeaveDays)
          : taxConfig.standardWorkingDays;

      const attendanceOt = emp.attendances.reduce(
        (sum, a) => sum + Number(a.overtimeHours),
        0,
      );
      const approvedOt = emp.leaveRequests
        .filter((l) => l.requestType === 'OVERTIME')
        .reduce((sum, l) => sum + Number(l.overtimeHours), 0);
      const totalOvertimeHours = Math.max(attendanceOt, approvedOt);

      const breakdown = this.calculateGrossToNet({
        baseSalary: Number(activeContract.baseSalary),
        allowances: Number(activeContract.allowances),
        probationRate: Number(activeContract.probationRate),
        workingDays,
        standardWorkingDays: taxConfig.standardWorkingDays,
        overtimeHours: totalOvertimeHours,
        dependentsCount: emp.dependentsCount,
        insuranceSalaryBase: activeContract.insuranceSalaryBase
          ? Number(activeContract.insuranceSalaryBase)
          : Number(activeContract.baseSalary),
        taxConfig,
      });

      const encryptedGross = CryptoUtil.encryptAes256(breakdown.grossSalary);
      const encryptedNet = CryptoUtil.encryptAes256(breakdown.netSalary);

      const slip = await this.prisma.payrollSlip.upsert({
        where: {
          userId_month_year: {
            userId: emp.id,
            month,
            year,
          },
        },
        update: {
          contractId: activeContract.id,
          workingDays: breakdown.workingDays,
          standardWorkingDays: breakdown.standardWorkingDays,
          baseSalary: breakdown.baseSalary,
          allowances: breakdown.allowances,
          overtimeHours: breakdown.overtimeHours,
          overtimePay: breakdown.overtimePay,
          grossSalary: breakdown.grossSalary,
          encryptedGrossSalary: encryptedGross,
          bhxhAmount: breakdown.bhxhAmount,
          bhytAmount: breakdown.bhytAmount,
          bhtnAmount: breakdown.bhtnAmount,
          totalInsurance: breakdown.totalInsurance,
          personalDeduction: breakdown.personalDeduction,
          dependentDeduction: breakdown.dependentDeduction,
          taxableIncome: breakdown.taxableIncome,
          personalIncomeTax: breakdown.personalIncomeTax,
          netSalary: breakdown.netSalary,
          encryptedNetSalary: encryptedNet,
          incompleteAttendance: hasIncompleteAttendance,
          status: targetStatus,
          generatedAt: new Date(),
        },
        create: {
          userId: emp.id,
          contractId: activeContract.id,
          month,
          year,
          workingDays: breakdown.workingDays,
          standardWorkingDays: breakdown.standardWorkingDays,
          baseSalary: breakdown.baseSalary,
          allowances: breakdown.allowances,
          overtimeHours: breakdown.overtimeHours,
          overtimePay: breakdown.overtimePay,
          grossSalary: breakdown.grossSalary,
          encryptedGrossSalary: encryptedGross,
          bhxhAmount: breakdown.bhxhAmount,
          bhytAmount: breakdown.bhytAmount,
          bhtnAmount: breakdown.bhtnAmount,
          totalInsurance: breakdown.totalInsurance,
          personalDeduction: breakdown.personalDeduction,
          dependentDeduction: breakdown.dependentDeduction,
          taxableIncome: breakdown.taxableIncome,
          personalIncomeTax: breakdown.personalIncomeTax,
          netSalary: breakdown.netSalary,
          encryptedNetSalary: encryptedNet,
          incompleteAttendance: hasIncompleteAttendance,
          status: targetStatus,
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
              dependentsCount: true,
            },
          },
        },
      });

      generatedSlips.push(slip);
    }

    await this.auditLog.record({
      actorId: options?.actorId || null,
      action: 'PAYROLL_BATCH_GENERATED',
      resourceType: 'payroll_slips',
      resourceId: `${year}-${String(month).padStart(2, '0')}`,
      details: { month, year, count: generatedSlips.length, status: targetStatus },
      ipAddress: options?.ipAddress,
    });

    this.logger.log(
      `Generated ${generatedSlips.length} payroll slips (${targetStatus}) for ${month}/${year}`,
    );
    return generatedSlips;
  }

  /**
   * SRS v2.0 UC-07: Approves and locks a monthly payroll period (DRAFT -> APPROVED).
   */
  async approveMonthlyPayroll(
    month: number,
    year: number,
    actorId?: string,
    ipAddress?: string,
  ) {
    const updated = await this.prisma.payrollSlip.updateMany({
      where: {
        month,
        year,
        status: { in: ['DRAFT', 'CONFIRMED'] },
      },
      data: {
        status: 'APPROVED',
        approvedBy: actorId || null,
        approvedAt: new Date(),
      },
    });

    await this.auditLog.record({
      actorId: actorId || null,
      action: 'PAYROLL_PERIOD_APPROVED_LOCKED',
      resourceType: 'payroll_slips',
      resourceId: `${year}-${String(month).padStart(2, '0')}`,
      details: { month, year, lockedSlipsCount: updated.count },
      ipAddress,
    });

    return {
      month,
      year,
      status: 'APPROVED',
      lockedCount: updated.count,
      message: `Đã chốt và khóa sổ kỳ lương tháng ${month}/${year} (${updated.count} phiếu lương).`,
    };
  }
}
