import { Module } from '@nestjs/common';
import { AssistantController } from './assistant.controller';
import { AssistantService } from './assistant.service';
import { WorkspaceModule } from '../workspace/workspace.module';
import { MeetingsModule } from '../meetings/meetings.module';

@Module({
  imports: [WorkspaceModule, MeetingsModule],
  controllers: [AssistantController],
  providers: [AssistantService],
})
export class AssistantModule {}
