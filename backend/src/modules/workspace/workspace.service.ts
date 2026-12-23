import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  CompanySubscriptionRecord,
  DailyWorkLogRecord,
  LeaveRequestV3,
  V3StoreService,
  WorkspaceMember,
  WorkspaceProject,
  WorkspaceTask,
} from '../../common/database/v3-store.service';

@Injectable()
export class WorkspaceService {
  constructor(private readonly store: V3StoreService) {}

  // ==================== EXECUTIVE DIRECTOR DASHBOARD ====================
  getDashboard() {
    const state = this.store.getState();
    const today = new Date().toISOString().slice(0, 10);

    const staff = state.members.filter(
      (m) => m.memberType === 'FULL_TIME' || m.memberType === 'PART_TIME',
    );
    const interns = state.members.filter((m) => m.memberType === 'INTERN');
    const thesisStudents = state.members.filter((m) => m.memberType === 'THESIS_STUDENT');
    const remoteMembers = state.members.filter((m) => m.workMode === 'REMOTE');

    const activeProjects = state.projects.filter((p) => p.status === 'ACTIVE');
    const topicProjects = state.projects.filter(
      (p) => p.category === 'INTERNSHIP_TOPIC' || p.category === 'THESIS_TOPIC',
    );

    const tasksByStatus = {
      TODO: state.tasks.filter((t) => t.status === 'TODO').length,
      IN_PROGRESS: state.tasks.filter((t) => t.status === 'IN_PROGRESS').length,
      REVIEW: state.tasks.filter((t) => t.status === 'REVIEW').length,
      DONE: state.tasks.filter((t) => t.status === 'DONE').length,
    };

    const overdueTasks = state.tasks.filter(
      (t) => t.status !== 'DONE' && t.deadline && t.deadline < today,
    );

    const mentorQuotas = staff
      .filter((m) => (m.maxMenteeQuota || 0) > 0)
      .map((mentor) => {
        const mentees = state.members.filter((s) => s.mentorId === mentor.id);
        return {
          mentorId: mentor.id,
          mentorName: mentor.fullName,
          jobTitle: mentor.jobTitle,
          currentMentees: mentees.length,
          maxQuota: mentor.maxMenteeQuota || 5,
          menteeNames: mentees.map((x) => x.fullName),
        };
      });

    const totalAiSeats = state.subscriptions.reduce((acc, s) => acc + s.totalSeats, 0);
    const usedAiSeats = state.subscriptions.reduce(
      (acc, s) => acc + s.assignedMemberNames.length,
      0,
    );
    const totalAiMonthlyCost = state.subscriptions.reduce(
      (acc, s) => acc + (s.status === 'ACTIVE' ? s.monthlyCost : 0),
      0,
    );

    const totalStipendMonth = state.dailyLogs
      .filter((l) => l.isBillableStipend)
      .reduce((acc, l) => acc + (l.stipendAmount || 0), 0);

    return {
      summary: {
        totalMembers: state.members.length,
        staffCount: staff.length,
        internCount: interns.length,
        thesisCount: thesisStudents.length,
        remoteCount: remoteMembers.length,
        totalProjects: state.projects.length,
        activeProjectsCount: activeProjects.length,
        topicCount: topicProjects.length,
        totalMeetings: state.meetings.length,
        totalTasks: state.tasks.length,
        tasksByStatus,
        overdueTasksCount: overdueTasks.length,
        todayLogsCount: state.dailyLogs.filter((l) => l.workDate === today).length,
        totalStipendMonth,
        aiSeats: { used: usedAiSeats, total: totalAiSeats, monthlyCost: totalAiMonthlyCost },
      },
      mentorQuotas,
      recentMeetings: state.meetings.slice(0, 3),
      upcomingTasks: state.tasks
        .filter((t) => t.status !== 'DONE')
        .sort((a, b) => (a.deadline || '9999').localeCompare(b.deadline || '9999'))
        .slice(0, 6),
      projects: state.projects,
    };
  }

  // ==================== MEMBERS & ACADEMIC (INTERN / THESIS) ====================
  listMembers(memberType?: string) {
    const members = this.store.getState().members;
    if (!memberType || memberType === 'ALL') return members;
    return members.filter((m) => m.memberType === memberType);
  }

  createMember(payload: Partial<WorkspaceMember>): WorkspaceMember {
    const state = this.store.getState();

    // Enforce mentor quota if mentorId is assigned
    if (payload.mentorId) {
      const mentor = state.members.find((m) => m.id === payload.mentorId);
      if (mentor && mentor.maxMenteeQuota) {
        const currentCount = state.members.filter((m) => m.mentorId === mentor.id).length;
        if (currentCount >= mentor.maxMenteeQuota) {
          throw new BadRequestException(
            `Mentor ${mentor.fullName} đã đạt giới hạn tối đa ${mentor.maxMenteeQuota} sinh viên hướng dẫn.`,
          );
        }
      }
    }

    const prefix =
      payload.memberType === 'INTERN'
        ? 'INT'
        : payload.memberType === 'THESIS_STUDENT'
          ? 'THS'
          : 'MGAI';
    const nextCode = `${prefix}-2026-${String(state.members.length + 1).padStart(2, '0')}`;

    const record: WorkspaceMember = {
      id: this.store.newId(),
      code: payload.code?.trim() || nextCode,
      fullName: payload.fullName?.trim() || 'Thành viên mới',
      email: payload.email?.trim() || `${nextCode.toLowerCase()}@megatechaiag.com`,
      phone: payload.phone,
      role:
        payload.role ||
        (payload.memberType === 'INTERN'
          ? 'INTERN'
          : payload.memberType === 'THESIS_STUDENT'
            ? 'THESIS_STUDENT'
            : 'STAFF'),
      memberType: payload.memberType || 'INTERN',
      department: payload.department?.trim() || 'Khối Kỹ thuật & AI',
      jobTitle: payload.jobTitle?.trim() || 'Thực tập sinh',
      workMode: payload.workMode || 'ONSITE',
      mentorId: payload.mentorId,
      maxMenteeQuota: payload.maxMenteeQuota,
      status: payload.status || 'ACTIVE',
      academicProfile: payload.academicProfile,
    };

    state.members.push(record);
    this.store.persist();
    return record;
  }

  updateMember(id: string, payload: Partial<WorkspaceMember>): WorkspaceMember {
    const state = this.store.getState();
    const member = state.members.find((m) => m.id === id);
    if (!member) throw new NotFoundException(`Không tìm thấy thành viên ${id}`);

    if (payload.mentorId && payload.mentorId !== member.mentorId) {
      const mentor = state.members.find((m) => m.id === payload.mentorId);
      if (mentor && mentor.maxMenteeQuota) {
        const currentCount = state.members.filter(
          (m) => m.mentorId === mentor.id && m.id !== id,
        ).length;
        if (currentCount >= mentor.maxMenteeQuota) {
          throw new BadRequestException(
            `Mentor ${mentor.fullName} đã đạt giới hạn tối đa ${mentor.maxMenteeQuota} sinh viên.`,
          );
        }
      }
    }

    Object.assign(member, {
      ...payload,
      id: member.id,
      academicProfile: payload.academicProfile
        ? { ...(member.academicProfile || {}), ...payload.academicProfile }
        : member.academicProfile,
    });
    this.store.persist();
    return member;
  }

  // ==================== PROJECTS & TOPICS ====================
  listProjects(category?: string) {
    const projects = this.store.getState().projects;
    if (!category || category === 'ALL') return projects;
    return projects.filter((p) => p.category === category);
  }

  createProject(payload: Partial<WorkspaceProject>): WorkspaceProject {
    const state = this.store.getState();
    const record: WorkspaceProject = {
      id: this.store.newId(),
      code:
        payload.code?.trim() ||
        `PRJ-${new Date().getFullYear()}-${String(state.projects.length + 1).padStart(2, '0')}`,
      name: payload.name?.trim() || 'Dự án / Đề tài mới',
      category: payload.category || 'CLIENT_PROJECT',
      clientName: payload.clientName,
      leadId: payload.leadId,
      leadName: payload.leadName?.trim() || 'Nguyễn Thị Bích',
      mentorId: payload.mentorId,
      mentorName: payload.mentorName,
      memberIds: Array.isArray(payload.memberIds) ? payload.memberIds : [],
      startDate: payload.startDate || new Date().toISOString().slice(0, 10),
      endDate: payload.endDate,
      status: payload.status || 'ACTIVE',
      progress: Number(payload.progress ?? 0),
      budget: payload.budget ? Number(payload.budget) : undefined,
      financeNote: payload.financeNote,
      isPaidForInterns: Boolean(payload.isPaidForInterns),
      maxStudents: payload.maxStudents ? Number(payload.maxStudents) : undefined,
      description: payload.description || '',
      milestones: Array.isArray(payload.milestones) ? payload.milestones : [],
      createdAt: new Date().toISOString(),
    };
    state.projects.unshift(record);
    this.store.persist();
    return record;
  }

  updateProject(id: string, payload: Partial<WorkspaceProject>): WorkspaceProject {
    const project = this.store.getState().projects.find((p) => p.id === id);
    if (!project) throw new NotFoundException(`Không tìm thấy dự án ${id}`);
    Object.assign(project, { ...payload, id: project.id });
    this.store.persist();
    return project;
  }

  toggleMilestone(projectId: string, milestoneId: string): WorkspaceProject {
    const project = this.store.getState().projects.find((p) => p.id === projectId);
    if (!project) throw new NotFoundException(`Không tìm thấy dự án ${projectId}`);
    const ms = project.milestones.find((m) => m.id === milestoneId);
    if (!ms) throw new NotFoundException(`Không tìm thấy mốc tiến độ ${milestoneId}`);
    ms.status = ms.status === 'COMPLETED' ? 'IN_PROGRESS' : 'COMPLETED';
    const done = project.milestones.filter((m) => m.status === 'COMPLETED').length;
    if (project.milestones.length > 0) {
      project.progress = Math.round((done / project.milestones.length) * 100);
    }
    this.store.persist();
    return project;
  }

  // ==================== TASKS ====================
  listTasks(filters?: { status?: string; projectId?: string; sourceType?: string }) {
    let tasks = [...this.store.getState().tasks];
    if (filters?.status && filters.status !== 'ALL') {
      tasks = tasks.filter((t) => t.status === filters.status);
    }
    if (filters?.projectId && filters.projectId !== 'ALL') {
      tasks = tasks.filter((t) => t.projectId === filters.projectId);
    }
    if (filters?.sourceType && filters.sourceType !== 'ALL') {
      tasks = tasks.filter((t) => t.sourceType === filters.sourceType);
    }
    return tasks;
  }

  createTask(payload: Partial<WorkspaceTask>): WorkspaceTask {
    const state = this.store.getState();
    const now = new Date().toISOString();
    const proj = payload.projectId
      ? state.projects.find((p) => p.id === payload.projectId)
      : undefined;
    const record: WorkspaceTask = {
      id: this.store.newId(),
      title: payload.title?.trim() || 'Đầu việc mới',
      description: payload.description,
      projectId: proj?.id || payload.projectId,
      projectName: proj?.name || payload.projectName,
      assigneeName: payload.assigneeName?.trim() || 'Chưa phân công',
      deadline: payload.deadline,
      priority: payload.priority || 'MEDIUM',
      status: payload.status || 'TODO',
      sourceType: payload.sourceType || 'MANUAL',
      sourceMeetingId: payload.sourceMeetingId,
      sourceMeetingCode: payload.sourceMeetingCode,
      createdAt: now,
      updatedAt: now,
    };
    state.tasks.unshift(record);
    this.store.persist();
    return record;
  }

  updateTask(id: string, payload: Partial<WorkspaceTask>): WorkspaceTask {
    const task = this.store.getState().tasks.find((t) => t.id === id);
    if (!task) throw new NotFoundException(`Không tìm thấy công việc ${id}`);
    Object.assign(task, { ...payload, id: task.id, updatedAt: new Date().toISOString() });
    this.store.persist();
    return task;
  }

  deleteTask(id: string) {
    const state = this.store.getState();
    const idx = state.tasks.findIndex((t) => t.id === id);
    if (idx === -1) throw new NotFoundException(`Không tìm thấy công việc ${id}`);
    state.tasks.splice(idx, 1);
    this.store.persist();
    return { deleted: true, id };
  }

  // ==================== DAILY WORK LOGS / REMOTE CHECK-IN & STIPEND ====================
  listDailyLogs(memberId?: string) {
    const logs = [...this.store.getState().dailyLogs].sort((a, b) =>
      b.workDate.localeCompare(a.workDate),
    );
    if (!memberId || memberId === 'ALL') return logs;
    return logs.filter((l) => l.memberId === memberId);
  }

  createDailyLog(payload: Partial<DailyWorkLogRecord>): DailyWorkLogRecord {
    const state = this.store.getState();
    const member = state.members.find((m) => m.id === payload.memberId);
    const project = payload.projectId
      ? state.projects.find((p) => p.id === payload.projectId)
      : undefined;

    const record: DailyWorkLogRecord = {
      id: this.store.newId(),
      memberId: member?.id || payload.memberId || 'unknown',
      memberName: member?.fullName || payload.memberName || 'Thành viên',
      memberType: member?.memberType || payload.memberType || 'INTERN',
      workDate: payload.workDate || new Date().toISOString().slice(0, 10),
      workMode: payload.workMode || 'OFFICE',
      checkInTime: payload.checkInTime || '08:00',
      checkOutTime: payload.checkOutTime || '17:00',
      hoursWorked: Number(payload.hoursWorked ?? 8),
      projectId: project?.id,
      projectName: project?.name || payload.projectName,
      summary: payload.summary?.trim() || 'Báo cáo công việc trong ngày',
      blockers: payload.blockers,
      isBillableStipend:
        payload.isBillableStipend !== undefined
          ? Boolean(payload.isBillableStipend)
          : Boolean(project?.isPaidForInterns),
      stipendAmount: Number(payload.stipendAmount ?? (project?.isPaidForInterns ? 150000 : 0)),
      approvedByLead: false,
    };

    state.dailyLogs.unshift(record);
    this.store.persist();
    return record;
  }

  approveDailyLog(id: string, approvedByLead: boolean): DailyWorkLogRecord {
    const log = this.store.getState().dailyLogs.find((l) => l.id === id);
    if (!log) throw new NotFoundException(`Không tìm thấy nhật ký công việc ${id}`);
    log.approvedByLead = approvedByLead;
    this.store.persist();
    return log;
  }

  // ==================== COMPANY AI / SAAS SUBSCRIPTIONS ====================
  listSubscriptions() {
    return this.store.getState().subscriptions;
  }

  createSubscription(payload: Partial<CompanySubscriptionRecord>): CompanySubscriptionRecord {
    const state = this.store.getState();
    const record: CompanySubscriptionRecord = {
      id: this.store.newId(),
      name: payload.name?.trim() || 'Gói Tài khoản AI Doanh nghiệp',
      provider: payload.provider?.trim() || 'AI Enterprise',
      monthlyCost: Number(payload.monthlyCost ?? 300000),
      totalSeats: Number(payload.totalSeats ?? 10),
      ownerEntity: payload.ownerEntity?.trim() || 'Công ty TNHH Công nghệ Mekong Green AI',
      renewalDate: payload.renewalDate || new Date().toISOString().slice(0, 10),
      status: payload.status || 'ACTIVE',
      assignedMemberNames: Array.isArray(payload.assignedMemberNames)
        ? payload.assignedMemberNames
        : [],
      notes: payload.notes,
    };
    state.subscriptions.unshift(record);
    this.store.persist();
    return record;
  }

  updateSubscription(
    id: string,
    payload: Partial<CompanySubscriptionRecord>,
  ): CompanySubscriptionRecord {
    const sub = this.store.getState().subscriptions.find((s) => s.id === id);
    if (!sub) throw new NotFoundException(`Không tìm thấy gói tài khoản ${id}`);
    Object.assign(sub, { ...payload, id: sub.id });
    this.store.persist();
    return sub;
  }

  // ==================== LEAVE & REMOTE/ONSITE REQUESTS ====================
  listLeaves(status?: string) {
    const list = [...(this.store.getState().leaveRequests || [])].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
    if (!status || status === 'ALL') return list;
    return list.filter((l) => l.status === status);
  }

  createLeave(payload: Partial<LeaveRequestV3>): LeaveRequestV3 {
    const state = this.store.getState();
    const member = state.members.find((m) => m.id === payload.memberId);
    const today = new Date().toISOString().slice(0, 10);
    const record: LeaveRequestV3 = {
      id: this.store.newId(),
      memberId: member?.id || payload.memberId || 'unknown',
      memberName: member?.fullName || payload.memberName || 'Thành viên',
      requestType: payload.requestType || 'WFH',
      startDate: payload.startDate || today,
      endDate: payload.endDate || payload.startDate || today,
      reason: payload.reason?.trim() || 'Đăng ký công tác / làm việc linh hoạt',
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    };
    state.leaveRequests.unshift(record);
    this.store.persist();
    return record;
  }

  updateLeaveStatus(id: string, status: 'APPROVED' | 'REJECTED'): LeaveRequestV3 {
    const lv = this.store.getState().leaveRequests.find((l) => l.id === id);
    if (!lv) throw new NotFoundException(`Không tìm thấy đơn ${id}`);
    lv.status = status;
    this.store.persist();
    return lv;
  }
}
