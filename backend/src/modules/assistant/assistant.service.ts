import { Injectable } from '@nestjs/common';
import { V3StoreService } from '../../common/database/v3-store.service';
import { WorkspaceService } from '../workspace/workspace.service';
import { MeetingsService } from '../meetings/meetings.service';

export interface AssistantActionResult {
  reply: string;
  actionTaken?: string;
  data?: any;
  downloadUrl?: string;
  navigateTo?: string;
  suggestions?: string[];
}

@Injectable()
export class AssistantService {
  constructor(
    private readonly store: V3StoreService,
    private readonly workspace: WorkspaceService,
    private readonly meetings: MeetingsService,
  ) {}

  private normalize(text: string): string {
    return (text || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd');
  }

  private findMemberInText(text: string) {
    const norm = this.normalize(text);
    const members = this.store.getState().members;
    // Try full name first, then last token (first name in Vietnamese)
    const exact = members.find((m) => norm.includes(this.normalize(m.fullName)));
    if (exact) return exact;
    return members.find((m) => {
      const parts = this.normalize(m.fullName).split(/\s+/);
      const givenName = parts[parts.length - 1];
      return givenName.length >= 2 && new RegExp(`\\b${givenName}\\b`).test(norm);
    });
  }

  private findProjectInText(text: string) {
    const norm = this.normalize(text);
    const projects = this.store.getState().projects;
    return projects.find(
      (p) =>
        norm.includes(this.normalize(p.code)) ||
        norm.includes(this.normalize(p.name)) ||
        (norm.includes('tay ninh') && this.normalize(p.name).includes('tay ninh')) ||
        (norm.includes('smart rice') && this.normalize(p.name).includes('smart rice')) ||
        (norm.includes('truyen hinh') && this.normalize(p.name).includes('truyen hinh')) ||
        (norm.includes('khoa luan') && p.category === 'THESIS_TOPIC'),
    );
  }

  private extractDate(text: string): string {
    const today = new Date();
    const year = today.getFullYear();
    const m = text.match(/(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](\d{2,4}))?/);
    if (m) {
      const d = String(Number(m[1])).padStart(2, '0');
      const mo = String(Number(m[2])).padStart(2, '0');
      const y = m[3] ? (m[3].length === 2 ? `20${m[3]}` : m[3]) : String(year);
      return `${y}-${mo}-${d}`;
    }
    return today.toISOString().slice(0, 10);
  }

  private extractHours(text: string): number {
    const m = text.match(/(\d+(?:[.,]\d+)?)\s*(?:tieng|gio|h\b)/i);
    if (m) return Number(m[1].replace(',', '.'));
    return 8;
  }

  async processMessage(message: string, activeUserId?: string): Promise<AssistantActionResult> {
    const raw = (message || '').trim();
    const norm = this.normalize(raw);
    const state = this.store.getState();
    const activeMember =
      state.members.find((m) => m.id === activeUserId) || state.members[0];

    // 1. EXECUTIVE BRIEFING / SUMMARY
    if (
      norm.includes('bao cao') ||
      norm.includes('tong quan') ||
      norm.includes('tinh hinh') ||
      norm.includes('thong ke') ||
      norm === 'hi' ||
      norm === 'hello' ||
      norm.includes('xin chao')
    ) {
      const dash = this.workspace.getDashboard();
      const s = dash.summary;
      const pendingLeaves = this.workspace.listLeaves('PENDING').length;
      const topTasks = dash.upcomingTasks
        .slice(0, 3)
        .map((t: any, i: number) => `${i + 1}. ${t.title} (${t.assigneeName} • Hạn: ${t.deadline || 'Chưa đặt'})`)
        .join('\n');

      return {
        actionTaken: 'DASHBOARD_SUMMARY',
        reply:
          `📊 **Báo cáo nhanh Mekong Green AI hôm nay:**\n` +
          `• **Nhân sự:** ${s.totalMembers} người (${s.staffCount} chính thức, ${s.internCount} thực tập sinh, ${s.thesisCount} khóa luận, ${s.remoteCount} đang Remote).\n` +
          `• **Dự án & Đề tài:** ${s.activeProjectsCount}/${s.totalProjects} đang triển khai.\n` +
          `• **Công việc:** Hoàn thành ${s.tasksByStatus.DONE}/${s.totalTasks} đầu việc (${s.tasksByStatus.IN_PROGRESS} đang làm, ${s.overdueTasksCount} trễ hạn).\n` +
          `• **Đơn từ chờ duyệt:** ${pendingLeaves} đơn.\n` +
          `• **Gói AI công ty:** Đã cấp ${s.aiSeats.used}/${s.aiSeats.total} slot.\n\n` +
          `**3 đầu việc ưu tiên sắp tới:**\n${topTasks || 'Hiện không còn đầu việc tồn đọng.'}`,
        navigateTo: '/',
        suggestions: [
          'Duyệt tất cả đơn đang chờ',
          'Chấm công remote hôm nay 8 tiếng làm Smart Rice',
          'Giao việc cho Khánh rà soát hồ sơ trước 29/12',
          'Tạo biên bản họp hôm nay',
        ],
      };
    }

    // 2. APPROVE ALL PENDING LEAVES
    if (norm.includes('duyet') && (norm.includes('don') || norm.includes('phep') || norm.includes('tat ca'))) {
      const pending = this.workspace.listLeaves('PENDING');
      if (pending.length === 0) {
        return {
          actionTaken: 'APPROVE_LEAVES',
          reply: '✅ Hiện không có đơn nghỉ phép / Remote / công tác nào đang chờ duyệt.',
          navigateTo: '/attendance',
        };
      }
      for (const lv of pending) {
        this.workspace.updateLeaveStatus(lv.id, 'APPROVED');
      }
      return {
        actionTaken: 'APPROVE_LEAVES',
        reply:
          `✅ Đã **tự động duyệt ${pending.length} đơn đang chờ**:\n` +
          pending.map((l) => `• ${l.memberName} (${l.startDate} → ${l.endDate}): ${l.reason}`).join('\n'),
        navigateTo: '/attendance',
        suggestions: ['Báo cáo nhanh hôm nay', 'Xem lịch sử chấm công'],
      };
    }

    // 3. CREATE LEAVE / WFH / ONSITE TRIP REQUEST
    if (
      (norm.includes('tao don') || norm.includes('xin nghi') || norm.includes('xin phep') || norm.includes('dang ky cong tac') || norm.includes('don cong tac') || norm.includes('don remote'))
    ) {
      const member = this.findMemberInText(raw) || activeMember;
      const dateStr = this.extractDate(raw);
      const requestType = norm.includes('cong tac')
        ? 'ONSITE_TRIP'
        : norm.includes('om') || norm.includes('benh')
          ? 'SICK_LEAVE'
          : norm.includes('remote') || norm.includes('wfh') || norm.includes('online')
            ? 'WFH'
            : 'ANNUAL_LEAVE';
      const created = this.workspace.createLeave({
        memberId: member.id,
        requestType,
        startDate: dateStr,
        endDate: dateStr,
        reason: raw,
      });
      return {
        actionTaken: 'CREATE_LEAVE',
        data: created,
        reply: `✅ Đã tạo đơn **${requestType}** cho **${created.memberName}** vào ngày **${created.startDate}** (trạng thái: Chờ duyệt).`,
        navigateTo: '/attendance',
        suggestions: ['Duyệt tất cả đơn đang chờ', 'Báo cáo nhanh hôm nay'],
      };
    }

    // 4. CHECK-IN / DAILY WORK LOG (OFFICE / REMOTE / STIPEND)
    if (norm.includes('cham cong') || norm.includes('check in') || norm.includes('checkin') || norm.includes('nhat ky')) {
      const member = this.findMemberInText(raw) || activeMember;
      const project = this.findProjectInText(raw) || state.projects[0];
      const workMode = norm.includes('remote') || norm.includes('online') || norm.includes('tai nha')
        ? 'REMOTE'
        : norm.includes('cong tac') || norm.includes('ban giao')
          ? 'ONSITE_CLIENT'
          : 'OFFICE';
      const hours = this.extractHours(raw);
      const isPaid = norm.includes('boi duong') || Boolean(project?.isPaidForInterns);

      const log = this.workspace.createDailyLog({
        memberId: member.id,
        workMode,
        hoursWorked: hours,
        projectId: project?.id,
        summary: raw,
        isBillableStipend: isPaid,
        stipendAmount: isPaid ? 150000 : 0,
      });

      return {
        actionTaken: 'CREATE_DAILY_LOG',
        data: log,
        reply:
          `✅ Đã **chấm công & lưu nhật ký** tự động:\n` +
          `• Nhân sự: **${log.memberName}**\n` +
          `• Hình thức: **${workMode === 'REMOTE' ? 'Remote' : workMode === 'ONSITE_CLIENT' ? 'Công tác' : 'Văn phòng'}** (${log.hoursWorked} giờ)\n` +
          `• Dự án/Đề tài: **${log.projectName || 'Chung'}**\n` +
          (log.isBillableStipend ? `• Bồi dưỡng dự án có phí: **150.000đ** (chờ Trưởng nhóm duyệt).` : ''),
        navigateTo: '/attendance',
        suggestions: ['Báo cáo nhanh hôm nay', 'Giao việc mới cho nhóm'],
      };
    }

    // 5. CREATE MEETING MINUTES + AUTO-SYNC TASKS + DOCX DOWNLOAD LINK
    if (norm.includes('bien ban') || norm.includes('tao cuoc hop')) {
      const dateStr = this.extractDate(raw);
      const cleanTitle = raw
        .replace(/^(tao|soan|lap)\s+(bien ban hop|bien ban|cuoc hop)\s*(hom nay)?\s*/i, '')
        .trim();
      const title = cleanTitle
        ? cleanTitle.startsWith('V/v')
          ? cleanTitle
          : `V/v ${cleanTitle}`
        : 'V/v họp giao ban định kỳ và phân công nhiệm vụ Mekong Green AI';

      const assignee = this.findMemberInText(raw);
      const project = this.findProjectInText(raw);

      const created = this.meetings.create({
        title,
        meetingDate: dateStr,
        attendees: ['Bích', 'Tâm', 'Khánh', 'Bằng', 'Trung'],
        sections: [
          {
            title: '1. Nội dung trao đổi và phương án thống nhất',
            items: [
              {
                label: 'Phương án chốt',
                content: cleanTitle || 'Thống nhất triển khai các đầu việc trọng tâm theo kế hoạch tháng.',
              },
            ],
          },
        ],
        actionItems: [
          {
            stt: 1,
            taskTitle: cleanTitle || 'Triển khai nội dung cuộc họp',
            assignees: assignee?.fullName || 'Các Trưởng nhóm',
            deadline: dateStr,
            expectedResult: 'Hoàn thành đúng tiến độ và báo cáo Ban Giám đốc.',
            projectId: project?.id,
          },
        ],
      });

      const synced = this.meetings.syncActionItemsToTasks(created.id);

      return {
        actionTaken: 'CREATE_MEETING',
        data: synced.meeting,
        downloadUrl: `/api/v1/meetings/${created.id}/export/docx`,
        reply:
          `📄 Đã **soạn xong Biên bản họp \`${created.code}\`** chuẩn mẫu Mekong Green AI & tự động tạo **${synced.createdCount} đầu việc** sang Kanban!\n` +
          `• Tiêu đề: **${created.title}**\n` +
          `• Ngày họp: **${created.meetingDate}**\n` +
          `• Bạn có thể bấm nút bên dưới để **tải ngay file Word (.DOCX)** hoặc vào trang Biên bản họp để chỉnh sửa chi tiết.`,
        navigateTo: '/meetings',
        suggestions: ['Báo cáo nhanh hôm nay', 'Xem bảng Kanban công việc'],
      };
    }

    // 6. ASSIGN AI SEAT (COMPANY SUBSCRIPTION)
    if ((norm.includes('cap') || norm.includes('them')) && (norm.includes('tai khoan ai') || norm.includes('slot ai') || norm.includes('goi ai'))) {
      const sub = state.subscriptions[0];
      if (!sub) {
        return { reply: 'Hiện chưa có gói tài khoản AI doanh nghiệp nào trong hệ thống.' };
      }
      const member = this.findMemberInText(raw);
      const nameToAdd =
        member?.fullName ||
        raw.replace(/.*(?:cho|them)\s+/i, '').trim() ||
        'Thành viên mới';

      if (sub.assignedMemberNames.includes(nameToAdd)) {
        return {
          reply: `ℹ️ **${nameToAdd}** đã có sẵn trong danh sách gói **${sub.name}** (${sub.assignedMemberNames.length}/${sub.totalSeats} slot).`,
          navigateTo: '/members',
        };
      }
      if (sub.assignedMemberNames.length >= sub.totalSeats) {
        return {
          reply: `⚠️ Gói **${sub.name}** đã dùng hết ${sub.totalSeats}/${sub.totalSeats} slot. Vui lòng thu hồi slot cũ hoặc mua thêm gói.`,
          navigateTo: '/members',
        };
      }
      this.workspace.updateSubscription(sub.id, {
        assignedMemberNames: [...sub.assignedMemberNames, nameToAdd],
      });
      return {
        actionTaken: 'ASSIGN_AI_SEAT',
        reply: `✅ Đã cấp **1 slot tài khoản AI doanh nghiệp** cho **${nameToAdd}** (đã dùng ${sub.assignedMemberNames.length}/${sub.totalSeats} slot).`,
        navigateTo: '/members',
      };
    }

    // 7. SWITCH STUDENT TO REMOTE MODE
    if ((norm.includes('chuyen') || norm.includes('bo tri')) && norm.includes('remote')) {
      const member = this.findMemberInText(raw);
      if (!member) {
        return {
          reply: 'Vui lòng ghi rõ tên sinh viên/nhân sự cần chuyển sang Remote (VD: *"Chuyển Nguyễn Minh Quân sang làm remote"*).',
        };
      }
      this.workspace.updateMember(member.id, {
        workMode: 'REMOTE',
        academicProfile: member.academicProfile
          ? { ...member.academicProfile, interviewStatus: 'REMOTE_EXTENDED' }
          : undefined,
      });
      return {
        actionTaken: 'TOGGLE_REMOTE',
        reply: `✅ Đã chuyển **${member.fullName}** sang chế độ **Làm Remote (Online tại nhà)**.`,
        navigateTo: '/academic',
      };
    }

    // 8. ADD INTERN / THESIS STUDENT
    if (norm.includes('them thuc tap') || norm.includes('them sinh vien') || norm.includes('them khoa luan')) {
      const isThesis = norm.includes('khoa luan');
      const mssvMatch = raw.match(/\b([A-Z]{2,4}\d{5,8})\b/i);
      const mentor = this.findMemberInText(raw.split(/mentor|huong dan/i)[1] || '');
      const nameMatch = raw.match(/(?:thuc tap sinh|sinh vien|khoa luan)\s+([^,\d]+?)(?:\s+mssv|\s+mentor|\s+huong dan|$)/i);
      const fullName = nameMatch ? nameMatch[1].trim() : 'Sinh viên mới';

      try {
        const created = this.workspace.createMember({
          fullName,
          memberType: isThesis ? 'THESIS_STUDENT' : 'INTERN',
          mentorId: mentor?.id || 'mem-khanh',
          department: isThesis ? 'Nhóm Khóa luận Tốt nghiệp' : 'Nhóm Thực tập AI',
          jobTitle: isThesis ? 'Sinh viên Khóa luận (Tự nguyện)' : 'Thực tập sinh',
          academicProfile: {
            university: 'Đại học An Giang (AGU)',
            faculty: 'Công nghệ Thông tin',
            studentCode: mssvMatch ? mssvMatch[1].toUpperCase() : 'DTH225999',
            cohort: 'Đợt mới 2026-2027',
            teamGroup: 'Nhóm Đề án Công ty',
            internshipStartDate: new Date().toISOString().slice(0, 10),
            internshipEndDate: '2027-02-23',
            voluntaryCommitment: true,
            interviewStatus: 'INTERNING',
            stipendProjectEligible: !isThesis,
          },
        });
        return {
          actionTaken: 'CREATE_STUDENT',
          data: created,
          reply:
            `🎓 Đã thêm hồ sơ **${isThesis ? 'Sinh viên Khóa luận' : 'Thực tập sinh'}**: **${created.fullName}** (${created.code})\n` +
            `• MSSV: **${created.academicProfile?.studentCode}**\n` +
            `• Mentor: **${mentor?.fullName || 'Nguyễn Duy Khánh'}**`,
          navigateTo: '/academic',
        };
      } catch (err: any) {
        return { reply: `⚠️ Không thể thêm sinh viên: ${err.message}` };
      }
    }

    // 9. CREATE PROJECT / TOPIC
    if (norm.includes('tao du an') || norm.includes('them du an') || norm.includes('tao de tai')) {
      const isTopic = norm.includes('de tai');
      const lead = this.findMemberInText(raw);
      const nameClean = raw
        .replace(/^(tao|them)\s+(du an|de tai)\s*(moi)?\s*/i, '')
        .split(/(?:phu trach|mentor|ngan sach)/i)[0]
        .trim();

      const created = this.workspace.createProject({
        name: nameClean || 'Dự án mới Mekong Green AI',
        category: isTopic
          ? norm.includes('khoa luan')
            ? 'THESIS_TOPIC'
            : 'INTERNSHIP_TOPIC'
          : 'CLIENT_PROJECT',
        leadName: lead?.fullName || activeMember.fullName,
        isPaidForInterns: !isTopic,
        description: `Được tạo nhanh qua Trợ lý AI bởi ${activeMember.fullName}.`,
      });
      return {
        actionTaken: 'CREATE_PROJECT',
        data: created,
        reply: `🚀 Đã tạo **${isTopic ? 'Đề tài' : 'Dự án'} mới**: **${created.name}** (\`${created.code}\`) — Phụ trách: **${created.leadName}**.`,
        navigateTo: '/projects',
      };
    }

    // 10. COMPLETE TASK OR CREATE TASK
    if (norm.includes('hoan thanh') && (norm.includes('viec') || norm.includes('task'))) {
      const openTasks = state.tasks.filter((t) => t.status !== 'DONE');
      const matched = openTasks.find((t) => {
        const tWords = this.normalize(t.title).split(/\s+/).filter((w) => w.length > 3);
        return tWords.some((w) => norm.includes(w));
      });
      if (matched) {
        this.workspace.updateTask(matched.id, { status: 'DONE' });
        return {
          actionTaken: 'COMPLETE_TASK',
          reply: `✅ Đã đánh dấu **HOÀN THÀNH** công việc: **${matched.title}**!`,
          navigateTo: '/projects',
        };
      }
    }

    if (norm.includes('giao viec') || norm.includes('tao viec') || norm.includes('tao task') || norm.includes('phan cong')) {
      const assignee = this.findMemberInText(raw);
      const project = this.findProjectInText(raw);
      const deadline = this.extractDate(raw);
      const title = raw
        .replace(/^(giao viec|tao viec|tao task|phan cong)\s*(cho)?\s*/i, '')
        .trim();

      const task = this.workspace.createTask({
        title: title || 'Đầu việc mới từ Trợ lý AI',
        assigneeName: assignee?.fullName || activeMember.fullName,
        projectId: project?.id,
        deadline,
        priority: 'HIGH',
        sourceType: 'MANUAL',
      });

      return {
        actionTaken: 'CREATE_TASK',
        data: task,
        reply:
          `✅ Đã **giao việc mới** lên bảng Kanban:\n` +
          `• Nội dung: **${task.title}**\n` +
          `• Phụ trách: **${task.assigneeName}**\n` +
          `• Hạn hoàn thành: **${task.deadline}**`,
        navigateTo: '/projects',
        suggestions: ['Báo cáo nhanh hôm nay', 'Tạo biên bản họp hôm nay'],
      };
    }

    // DEFAULT HELPFUL GUIDE
    return {
      reply:
        `Tôi là **Trợ lý AI Mekong Green AI** — bạn chỉ cần nhắn tự nhiên, tôi sẽ thực hiện ngay:\n` +
        `• **Báo cáo:** *"Báo cáo nhanh hôm nay"*\n` +
        `• **Chấm công:** *"Chấm công remote hôm nay cho Quân làm Smart Rice 8 tiếng"*\n` +
        `• **Biên bản họp:** *"Tạo biên bản họp hôm nay về bàn giao dự án Tây Ninh"* (tự xuất Word .DOCX)\n` +
        `• **Giao việc:** *"Giao việc cho Khánh hoàn thiện hồ sơ Smart Rice trước 29/12"*\n` +
        `• **Đơn từ:** *"Duyệt tất cả đơn đang chờ"* hoặc *"Tạo đơn công tác cho Bằng ngày 31/12"*\n` +
        `• **Thực tập & AI:** *"Chuyển Quân sang remote"* hoặc *"Cấp tài khoản AI cho Phúc"*`,
      suggestions: [
        'Báo cáo nhanh hôm nay',
        'Tạo biên bản họp hôm nay về bàn giao Tây Ninh',
        'Chấm công remote hôm nay 8 tiếng làm Smart Rice',
        'Duyệt tất cả đơn đang chờ',
      ],
    };
  }
}
