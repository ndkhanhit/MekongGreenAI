import { Module } from '@nestjs/common';
import { UsersController } from './users.controller';
import { OrgChartService } from './org-chart.service';
import { PrismaService } from '../../common/database/prisma.service';

@Module({
  controllers: [UsersController],
  providers: [OrgChartService, PrismaService],
  exports: [OrgChartService],
})
export class UsersModule {}
