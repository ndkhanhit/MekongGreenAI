import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { WorkspaceService } from './workspace.service';
import {
  CompanySubscriptionRecord,
  DailyWorkLogRecord,
  LeaveRequestV3,
  WorkspaceMember,
  WorkspaceProject,
  WorkspaceTask,
} from '../../common/database/v3-store.service';

@Controller('api/v1/workspace')
export class WorkspaceController {
  constructor(private readonly workspaceService: WorkspaceService) {}

  @Get('dashboard')
  getDashboard() {
    return this.workspaceService.getDashboard();
  }

  // Members & Intern/Thesis
  @Get('members')
  listMembers(@Query('memberType') memberType?: string) {
    return this.workspaceService.listMembers(memberType);
  }

  @Post('members')
  createMember(@Body() payload: Partial<WorkspaceMember>) {
    return this.workspaceService.createMember(payload);
  }

  @Put('members/:id')
  updateMember(@Param('id') id: string, @Body() payload: Partial<WorkspaceMember>) {
    return this.workspaceService.updateMember(id, payload);
  }

  // Projects & Topics
  @Get('projects')
  listProjects(@Query('category') category?: string) {
    return this.workspaceService.listProjects(category);
  }

  @Post('projects')
  createProject(@Body() payload: Partial<WorkspaceProject>) {
    return this.workspaceService.createProject(payload);
  }

  @Put('projects/:id')
  updateProject(@Param('id') id: string, @Body() payload: Partial<WorkspaceProject>) {
    return this.workspaceService.updateProject(id, payload);
  }

  @Patch('projects/:id/milestones/:msId/toggle')
  toggleMilestone(@Param('id') id: string, @Param('msId') msId: string) {
    return this.workspaceService.toggleMilestone(id, msId);
  }

  // Tasks
  @Get('tasks')
  listTasks(
    @Query('status') status?: string,
    @Query('projectId') projectId?: string,
    @Query('sourceType') sourceType?: string,
  ) {
    return this.workspaceService.listTasks({ status, projectId, sourceType });
  }

  @Post('tasks')
  createTask(@Body() payload: Partial<WorkspaceTask>) {
    return this.workspaceService.createTask(payload);
  }

  @Patch('tasks/:id')
  updateTask(@Param('id') id: string, @Body() payload: Partial<WorkspaceTask>) {
    return this.workspaceService.updateTask(id, payload);
  }

  @Delete('tasks/:id')
  deleteTask(@Param('id') id: string) {
    return this.workspaceService.deleteTask(id);
  }

  // Daily Work Logs / Remote Check-in & Intern Logbook
  @Get('daily-logs')
  listDailyLogs(@Query('memberId') memberId?: string) {
    return this.workspaceService.listDailyLogs(memberId);
  }

  @Post('daily-logs')
  createDailyLog(@Body() payload: Partial<DailyWorkLogRecord>) {
    return this.workspaceService.createDailyLog(payload);
  }

  @Patch('daily-logs/:id/approve')
  approveDailyLog(@Param('id') id: string, @Body() body: { approvedByLead: boolean }) {
    return this.workspaceService.approveDailyLog(id, Boolean(body.approvedByLead));
  }

  // Company AI / SaaS Subscriptions
  @Get('subscriptions')
  listSubscriptions() {
    return this.workspaceService.listSubscriptions();
  }

  @Post('subscriptions')
  createSubscription(@Body() payload: Partial<CompanySubscriptionRecord>) {
    return this.workspaceService.createSubscription(payload);
  }

  @Put('subscriptions/:id')
  updateSubscription(
    @Param('id') id: string,
    @Body() payload: Partial<CompanySubscriptionRecord>,
  ) {
    return this.workspaceService.updateSubscription(id, payload);
  }

  // Leave / WFH / Onsite requests
  @Get('leaves')
  listLeaves(@Query('status') status?: string) {
    return this.workspaceService.listLeaves(status);
  }

  @Post('leaves')
  createLeave(@Body() payload: Partial<LeaveRequestV3>) {
    return this.workspaceService.createLeave(payload);
  }

  @Patch('leaves/:id/status')
  updateLeaveStatus(@Param('id') id: string, @Body() body: { status: 'APPROVED' | 'REJECTED' }) {
    return this.workspaceService.updateLeaveStatus(id, body.status);
  }
}
