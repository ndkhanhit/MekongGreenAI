import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { V3StoreModule } from './common/database/v3-store.module';
import { HrModule } from './modules/hr/hr.module';
import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { AttendanceModule } from './modules/attendance/attendance.module';
import { DevicesModule } from './modules/devices/devices.module';
import { LeaveModule } from './modules/leave/leave.module';
import { ResourceScheduleModule } from './modules/schedule/schedule.module';
import { PayrollModule } from './modules/payroll/payroll.module';
import { MeetingsModule } from './modules/meetings/meetings.module';
import { WorkspaceModule } from './modules/workspace/workspace.module';
import { AssistantModule } from './modules/assistant/assistant.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '.env.example'],
    }),
    V3StoreModule,
    HrModule,
    AuthModule,
    UsersModule,
    AttendanceModule,
    DevicesModule,
    LeaveModule,
    ResourceScheduleModule,
    PayrollModule,
    MeetingsModule,
    WorkspaceModule,
    AssistantModule,
  ],
})
export class AppModule {}
