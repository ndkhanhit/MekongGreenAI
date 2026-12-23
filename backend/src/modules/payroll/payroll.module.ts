import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { PayrollController } from './payroll.controller';
import { PayrollEngineService } from './payroll-engine.service';
import { PayslipService } from './payslip.service';
import { MonthlyPayrollJob } from './jobs/monthly-payroll.job';
import { PrismaService } from '../../common/database/prisma.service';
import { AuditLogService } from '../../common/audit/audit-log.service';

@Module({
  imports: [ScheduleModule.forRoot()],
  controllers: [PayrollController],
  providers: [
    PayrollEngineService,
    PayslipService,
    MonthlyPayrollJob,
    PrismaService,
    AuditLogService,
  ],
  exports: [PayrollEngineService, PayslipService],
})
export class PayrollModule {}
