import { NextRequest, NextResponse } from 'next/server';
import {
  getDashboardData,
  getStore,
  handleAssistantChat,
  newId,
  saveStore,
} from '../../../../lib/v3-runtime';
import { generateMeetingDocxBuffer } from '../../../../lib/meeting-docx';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

async function routeRequest(req: NextRequest, segments: string[]) {
  const method = req.method.toUpperCase();
  const p = segments.join('/');
  const state = getStore();
  const url = req.nextUrl;
  const body =
    method === 'POST' || method === 'PUT' || method === 'PATCH'
      ? await req.json().catch(() => ({}))
      : {};

  // 1. Assistant
  if (p === 'assistant/chat' && method === 'POST') {
    return NextResponse.json(handleAssistantChat(body.message || '', body.activeUserId));
  }

  // 2. Dashboard
  if (p === 'workspace/dashboard' && method === 'GET') {
    return NextResponse.json(getDashboardData());
  }

  // 3. Members
  if (p === 'workspace/members' && method === 'GET') {
    const mt = url.searchParams.get('memberType');
    const list = mt && mt !== 'ALL' ? state.members.filter((m) => m.memberType === mt) : state.members;
    return NextResponse.json(list);
  }
  if (p === 'workspace/members' && method === 'POST') {
    if (body.mentorId) {
      const mentor = state.members.find((m) => m.id === body.mentorId);
      if (mentor && mentor.maxMenteeQuota) {
        const cnt = state.members.filter((m) => m.mentorId === mentor.id).length;
        if (cnt >= mentor.maxMenteeQuota) {
          return NextResponse.json(
            { message: `Mentor ${mentor.fullName} đã đạt giới hạn tối đa ${mentor.maxMenteeQuota} sinh viên.` },
            { status: 400 },
          );
        }
      }
    }
    const prefix = body.memberType === 'INTERN' ? 'INT' : body.memberType === 'THESIS_STUDENT' ? 'THS' : 'MGAI';
    const record = {
      id: newId(),
      code: body.code || `${prefix}-2026-${String(state.members.length + 1).padStart(2, '0')}`,
      fullName: body.fullName || 'Thành viên mới',
      email: body.email || `${prefix.toLowerCase()}@megatechaiag.com`,
      role: body.role || 'STAFF',
      memberType: body.memberType || 'INTERN',
      department: body.department || 'Khối Kỹ thuật & AI',
      jobTitle: body.jobTitle || 'Thực tập sinh',
      workMode: body.workMode || 'ONSITE',
      mentorId: body.mentorId,
      maxMenteeQuota: body.maxMenteeQuota,
      status: body.status || 'ACTIVE',
      academicProfile: body.academicProfile,
    };
    state.members.push(record);
    saveStore();
    return NextResponse.json(record, { status: 201 });
  }
  if (segments[0] === 'workspace' && segments[1] === 'members' && segments[2] && method === 'PUT') {
    const m = state.members.find((x) => x.id === segments[2]);
    if (!m) return NextResponse.json({ message: 'Not found' }, { status: 404 });
    Object.assign(m, {
      ...body,
      id: m.id,
      academicProfile: body.academicProfile ? { ...(m.academicProfile || {}), ...body.academicProfile } : m.academicProfile,
    });
    saveStore();
    return NextResponse.json(m);
  }

  // 4. Projects & Milestones
  if (p === 'workspace/projects' && method === 'GET') {
    const cat = url.searchParams.get('category');
    return NextResponse.json(
      cat && cat !== 'ALL' ? state.projects.filter((x) => x.category === cat) : state.projects,
    );
  }
  if (p === 'workspace/projects' && method === 'POST') {
    const rec = {
      id: newId(),
      code: body.code || `PRJ-2026-${String(state.projects.length + 1).padStart(2, '0')}`,
      name: body.name || 'Dự án mới',
      category: body.category || 'CLIENT_PROJECT',
      clientName: body.clientName,
      leadName: body.leadName || 'Nguyễn Thị Bích',
      memberIds: body.memberIds || [],
      startDate: body.startDate || new Date().toISOString().slice(0, 10),
      status: body.status || 'ACTIVE',
      progress: Number(body.progress ?? 0),
      budget: body.budget ? Number(body.budget) : undefined,
      financeNote: body.financeNote,
      isPaidForInterns: Boolean(body.isPaidForInterns),
      description: body.description || '',
      milestones: body.milestones || [],
      createdAt: new Date().toISOString(),
    };
    state.projects.unshift(rec);
    saveStore();
    return NextResponse.json(rec, { status: 201 });
  }
  if (
    segments[0] === 'workspace' &&
    segments[1] === 'projects' &&
    segments[3] === 'milestones' &&
    segments[5] === 'toggle' &&
    method === 'PATCH'
  ) {
    const prj = state.projects.find((x) => x.id === segments[2]);
    if (!prj) return NextResponse.json({ message: 'Not found' }, { status: 404 });
    const ms = (prj.milestones || []).find((m: any) => m.id === segments[4]);
    if (!ms) return NextResponse.json({ message: 'Milestone not found' }, { status: 404 });
    ms.status = ms.status === 'COMPLETED' ? 'IN_PROGRESS' : 'COMPLETED';
    const done = prj.milestones.filter((m: any) => m.status === 'COMPLETED').length;
    if (prj.milestones.length > 0) prj.progress = Math.round((done / prj.milestones.length) * 100);
    saveStore();
    return NextResponse.json(prj);
  }

  // 5. Tasks
  if (p === 'workspace/tasks' && method === 'GET') {
    let tasks = [...state.tasks];
    const st = url.searchParams.get('status');
    const pid = url.searchParams.get('projectId');
    if (st && st !== 'ALL') tasks = tasks.filter((t) => t.status === st);
    if (pid && pid !== 'ALL') tasks = tasks.filter((t) => t.projectId === pid);
    return NextResponse.json(tasks);
  }
  if (p === 'workspace/tasks' && method === 'POST') {
    const prj = body.projectId ? state.projects.find((x) => x.id === body.projectId) : undefined;
    const rec = {
      id: newId(),
      title: body.title || 'Đầu việc mới',
      description: body.description,
      projectId: prj?.id || body.projectId,
      projectName: prj?.name || body.projectName,
      assigneeName: body.assigneeName || 'Chưa phân công',
      deadline: body.deadline,
      priority: body.priority || 'MEDIUM',
      status: body.status || 'TODO',
      sourceType: body.sourceType || 'MANUAL',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    state.tasks.unshift(rec);
    saveStore();
    return NextResponse.json(rec, { status: 201 });
  }
  if (segments[0] === 'workspace' && segments[1] === 'tasks' && segments[2]) {
    if (method === 'PATCH') {
      const t = state.tasks.find((x) => x.id === segments[2]);
      if (!t) return NextResponse.json({ message: 'Not found' }, { status: 404 });
      Object.assign(t, { ...body, id: t.id, updatedAt: new Date().toISOString() });
      saveStore();
      return NextResponse.json(t);
    }
    if (method === 'DELETE') {
      const idx = state.tasks.findIndex((x) => x.id === segments[2]);
      if (idx !== -1) {
        state.tasks.splice(idx, 1);
        saveStore();
      }
      return NextResponse.json({ deleted: true, id: segments[2] });
    }
  }

  // 6. Daily Logs
  if (p === 'workspace/daily-logs' && method === 'GET') {
    return NextResponse.json(state.dailyLogs);
  }
  if (p === 'workspace/daily-logs' && method === 'POST') {
    const member = state.members.find((m) => m.id === body.memberId);
    const project = body.projectId ? state.projects.find((x) => x.id === body.projectId) : undefined;
    const rec = {
      id: newId(),
      memberId: member?.id || body.memberId || 'unknown',
      memberName: member?.fullName || body.memberName || 'Thành viên',
      memberType: member?.memberType || 'INTERN',
      workDate: body.workDate || new Date().toISOString().slice(0, 10),
      workMode: body.workMode || 'OFFICE',
      checkInTime: body.checkInTime || '08:00',
      checkOutTime: body.checkOutTime || '17:00',
      hoursWorked: Number(body.hoursWorked ?? 8),
      projectId: project?.id,
      projectName: project?.name,
      summary: body.summary || 'Báo cáo công việc ngày',
      isBillableStipend: Boolean(body.isBillableStipend),
      stipendAmount: Number(body.stipendAmount ?? (body.isBillableStipend ? 150000 : 0)),
      approvedByLead: false,
    };
    state.dailyLogs.unshift(rec);
    saveStore();
    return NextResponse.json(rec, { status: 201 });
  }
  if (
    segments[0] === 'workspace' &&
    segments[1] === 'daily-logs' &&
    segments[3] === 'approve' &&
    method === 'PATCH'
  ) {
    const log = state.dailyLogs.find((x) => x.id === segments[2]);
    if (!log) return NextResponse.json({ message: 'Not found' }, { status: 404 });
    log.approvedByLead = Boolean(body.approvedByLead);
    saveStore();
    return NextResponse.json(log);
  }

  // 7. Subscriptions
  if (p === 'workspace/subscriptions' && method === 'GET') {
    return NextResponse.json(state.subscriptions);
  }
  if (segments[0] === 'workspace' && segments[1] === 'subscriptions' && segments[2] && method === 'PUT') {
    const sub = state.subscriptions.find((x) => x.id === segments[2]);
    if (!sub) return NextResponse.json({ message: 'Not found' }, { status: 404 });
    Object.assign(sub, { ...body, id: sub.id });
    saveStore();
    return NextResponse.json(sub);
  }

  // 8. Leaves
  if (p === 'workspace/leaves' && method === 'GET') {
    const st = url.searchParams.get('status');
    return NextResponse.json(
      st && st !== 'ALL' ? state.leaveRequests.filter((l) => l.status === st) : state.leaveRequests,
    );
  }
  if (p === 'workspace/leaves' && method === 'POST') {
    const member = state.members.find((m) => m.id === body.memberId);
    const today = new Date().toISOString().slice(0, 10);
    const rec = {
      id: newId(),
      memberId: member?.id || body.memberId || 'unknown',
      memberName: member?.fullName || 'Thành viên',
      requestType: body.requestType || 'WFH',
      startDate: body.startDate || today,
      endDate: body.endDate || body.startDate || today,
      reason: body.reason || 'Đăng ký công tác / làm việc linh hoạt',
      status: 'PENDING',
      createdAt: new Date().toISOString(),
    };
    state.leaveRequests.unshift(rec);
    saveStore();
    return NextResponse.json(rec, { status: 201 });
  }
  if (
    segments[0] === 'workspace' &&
    segments[1] === 'leaves' &&
    segments[3] === 'status' &&
    method === 'PATCH'
  ) {
    const lv = state.leaveRequests.find((x) => x.id === segments[2]);
    if (!lv) return NextResponse.json({ message: 'Not found' }, { status: 404 });
    lv.status = body.status;
    saveStore();
    return NextResponse.json(lv);
  }

  // 9. Meetings + DOCX export + sync-tasks
  if (p === 'meetings' && method === 'GET') {
    return NextResponse.json(state.meetings);
  }
  if (p === 'meetings' && method === 'POST') {
    const now = new Date();
    const rec = {
      id: newId(),
      code: body.code?.trim() || `${String(state.meetings.length + 1).padStart(2, '0')}/${now.getFullYear()}/BB-MGAI`,
      title: body.title || 'V/v họp giao ban định kỳ Mekong Green AI',
      meetingDate: body.meetingDate || now.toISOString().slice(0, 10),
      startTime: body.startTime || '08:30',
      endTime: body.endTime || '10:30',
      location: body.location || 'Văn phòng Công ty TNHH Công nghệ Mekong Green AI (183 Hà Huy Tập, Long Xuyên, An Giang).',
      chairperson: body.chairperson || 'Đoàn Quân Bảo, Chủ tịch hội đồng quản trị',
      directorRep: body.directorRep || 'Bích (Giám đốc điều hành)',
      scientificAdvisor: body.scientificAdvisor || 'Đoàn Thanh Nghị',
      secretary: body.secretary || 'Nguyễn Duy Khánh',
      attendees: Array.isArray(body.attendees) ? body.attendees : [],
      absentees: Array.isArray(body.absentees) ? body.absentees : [],
      sections: Array.isArray(body.sections) ? body.sections : [],
      actionItems: Array.isArray(body.actionItems)
        ? body.actionItems.map((a: any, i: number) => ({ ...a, stt: i + 1 }))
        : [],
      status: body.status || 'DRAFT',
      tasksSynced: false,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
    state.meetings.unshift(rec);
    saveStore();
    return NextResponse.json(rec, { status: 201 });
  }
  if (segments[0] === 'meetings' && segments[1]) {
    const m = state.meetings.find((x) => x.id === segments[1]);
    if (!m) return NextResponse.json({ message: 'Not found' }, { status: 404 });

    if (segments[2] === 'export' && segments[3] === 'docx' && method === 'GET') {
      const buffer = await generateMeetingDocxBuffer(m);
      const safeCode = (m.code || 'BB-MGAI').replace(/[^a-zA-Z0-9_-]/g, '_');
      return new NextResponse(new Uint8Array(buffer), {
        status: 200,
        headers: {
          'Content-Type':
            'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'Content-Disposition': `attachment; filename="Bien_ban_hop_${safeCode}_${m.meetingDate}.docx"`,
        },
      });
    }

    if (segments[2] === 'sync-tasks' && method === 'POST') {
      const created: any[] = [];
      const now = new Date().toISOString();
      for (const item of m.actionItems || []) {
        if (item.syncedTaskId && state.tasks.some((t) => t.id === item.syncedTaskId)) continue;
        const proj = item.projectId ? state.projects.find((x) => x.id === item.projectId) : undefined;
        const nt = {
          id: newId(),
          title: item.taskTitle,
          description: item.expectedResult,
          projectId: proj?.id,
          projectName: proj?.name,
          assigneeName: item.assignees || 'Chưa phân công',
          deadline: item.deadline || undefined,
          priority: 'HIGH',
          status: 'TODO',
          sourceType: 'MEETING',
          sourceMeetingId: m.id,
          sourceMeetingCode: m.code,
          createdAt: now,
          updatedAt: now,
        };
        item.syncedTaskId = nt.id;
        state.tasks.unshift(nt);
        created.push(nt);
      }
      m.status = 'FINALIZED';
      m.tasksSynced = true;
      m.updatedAt = now;
      saveStore();
      return NextResponse.json({ meeting: m, createdCount: created.length, tasks: created });
    }

    if (!segments[2] && method === 'GET') return NextResponse.json(m);
    if (!segments[2] && method === 'PUT') {
      Object.assign(m, { ...body, id: m.id, updatedAt: new Date().toISOString() });
      saveStore();
      return NextResponse.json(m);
    }
    if (!segments[2] && method === 'DELETE') {
      const idx = state.meetings.findIndex((x) => x.id === m.id);
      if (idx !== -1) state.meetings.splice(idx, 1);
      saveStore();
      return NextResponse.json({ deleted: true, id: m.id });
    }
  }

  return NextResponse.json({ message: `Endpoint /api/v1/${p} not found` }, { status: 404 });
}

export async function GET(req: NextRequest, ctx: { params: { path: string[] } }) {
  return routeRequest(req, ctx.params.path || []);
}
export async function POST(req: NextRequest, ctx: { params: { path: string[] } }) {
  return routeRequest(req, ctx.params.path || []);
}
export async function PUT(req: NextRequest, ctx: { params: { path: string[] } }) {
  return routeRequest(req, ctx.params.path || []);
}
export async function PATCH(req: NextRequest, ctx: { params: { path: string[] } }) {
  return routeRequest(req, ctx.params.path || []);
}
export async function DELETE(req: NextRequest, ctx: { params: { path: string[] } }) {
  return routeRequest(req, ctx.params.path || []);
}
