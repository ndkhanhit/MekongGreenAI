import { Module } from '@nestjs/common';
import { ScheduleController } from './schedule.controller';
import { AllocationService } from './allocation.service';
import { BenchService } from './bench.service';
import { PrismaService } from '../../common/database/prisma.service';

@Module({
  controllers: [ScheduleController],
  providers: [AllocationService, BenchService, PrismaService],
  exports: [AllocationService, BenchService],
})
export class ResourceScheduleModule {}
