import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PayrollEngineService } from '../payroll-engine.service';

@Injectable()
export class MonthlyPayrollJob {
  private readonly logger = new Logger(MonthlyPayrollJob.name);

  constructor(private readonly payrollEngineService: PayrollEngineService) {}

  /**
   * Checks whether a given date is the last calendar day of its month.
   */
  public isLastDayOfMonth(date = new Date()): boolean {
    const tomorrow = new Date(date);
    tomorrow.setDate(date.getDate() + 1);
    return tomorrow.getDate() === 1;
  }

  /**
   * Runs at 23:55 on days 28-31 of every month and triggers automatic attendance
   * lock & monthly payroll generation on the actual last day of the month.
   */
  @Cron('0 55 23 28-31 * *', {
    name: 'monthly-payroll-closing-worker',
    timeZone: 'Asia/Ho_Chi_Minh',
  })
  async handleEndOfMonthPayrollClosing(): Promise<void> {
    const now = new Date();
    if (!this.isLastDayOfMonth(now)) {
      return;
    }

    const month = now.getMonth() + 1;
    const year = now.getFullYear();

    this.logger.log(
      `[MonthlyPayrollJob] Starting end-of-month attendance closing & payroll calculation for ${month}/${year}...`,
    );

    const slips = await this.payrollEngineService.generateMonthlyPayroll(month, year);

    this.logger.log(
      `[MonthlyPayrollJob] Completed payroll closing for ${month}/${year}: ${slips.length} slips generated.`,
    );
  }
}
