import { Module } from '@nestjs/common';
import { LeaveController } from './leave.controller';
import { LeaveService } from './leave.service';
import { SlackService } from '../../integrations/slack/slack.service';
import { PrismaService } from '../../common/database/prisma.service';

@Module({
  controllers: [LeaveController],
  providers: [LeaveService, SlackService, PrismaService],
  exports: [LeaveService, SlackService],
})
export class LeaveModule {}
