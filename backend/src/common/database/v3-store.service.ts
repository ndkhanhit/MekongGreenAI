import { Injectable, Logger } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';
import * as crypto from 'crypto';

export type MemberType = 'FULL_TIME' | 'PART_TIME' | 'INTERN' | 'THESIS_STUDENT';
export type WorkMode = 'ONSITE' | 'REMOTE' | 'HYBRID';
export type ProjectCategory =
  | 'CLIENT_PROJECT'
  | 'INTERNAL_PROJECT'
  | 'BIDDING'
  | 'RND_IP'
  | 'INTERNSHIP_TOPIC'
  | 'THESIS_TOPIC';
export type TaskStatus = 'TODO' | 'IN_PROGRESS' | 'REVIEW' | 'DONE';
export type TaskPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface AcademicProfileData {
  university: string;
  faculty: string;
  studentCode: string;
  cohort: string;
  teamGroup: string;
  internshipStartDate: string;
  internshipEndDate: string;
  voluntaryCommitment: boolean;
  interviewStatus: 'INTERVIEWING' | 'ACCEPTED' | 'INTERNING' | 'REMOTE_EXTENDED' | 'COMPLETED';
  stipendProjectEligible: boolean;
  evaluationScore?: number;
  evaluationNote?: string;
  topicId?: string;
}

export interface WorkspaceMember {
  id: string;
  code: string;
  fullName: string;
  email: string;
  phone?: string;
  role: 'DIRECTOR' | 'ADVISOR' | 'MANAGER' | 'STAFF' | 'INTERN' | 'THESIS_STUDENT';
  memberType: MemberType;
  department: string;
  jobTitle: string;
  workMode: WorkMode;
  mentorId?: string;
  maxMenteeQuota?: number;
  status: 'ACTIVE' | 'ON_LEAVE' | 'COMPLETED';
  academicProfile?: AcademicProfileData;
}

export interface ProjectMilestone {
  id: string;
  title: string;
  dueDate: string;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
}

export interface WorkspaceProject {
  id: string;
  code: string;
  name: string;
  category: ProjectCategory;
  clientName?: string;
  leadId?: string;
  leadName: string;
  mentorId?: string;
  mentorName?: string;
  memberIds: string[];
  startDate: string;
  endDate?: string;
  status: 'PLANNING' | 'ACTIVE' | 'ON_HOLD' | 'COMPLETED';
  progress: number;
  budget?: number;
  financeNote?: string;
  isPaidForInterns?: boolean;
  maxStudents?: number;
  description: string;
  milestones: ProjectMilestone[];
  createdAt: string;
}

export interface WorkspaceTask {
  id: string;
  title: string;
  description?: string;
  projectId?: string;
  projectName?: string;
  assigneeName: string;
  deadline?: string;
  priority: TaskPriority;
  status: TaskStatus;
  sourceType: 'MANUAL' | 'MEETING' | 'ACADEMIC';
  sourceMeetingId?: string;
  sourceMeetingCode?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MeetingSectionItem {
  label: string;
  content: string;
}

export interface MeetingSection {
  title: string;
  items: MeetingSectionItem[];
}

export interface MeetingActionItem {
  stt: number;
  taskTitle: string;
  assignees: string;
  deadline: string;
  expectedResult: string;
  projectId?: string;
  syncedTaskId?: string;
}

export interface MeetingMinuteRecord {
  id: string;
  code: string;
  title: string;
  meetingDate: string;
  startTime: string;
  endTime: string;
  location: string;
  chairperson: string;
  directorRep: string;
  scientificAdvisor: string;
  secretary: string;
  attendees: string[];
  absentees: string[];
  sections: MeetingSection[];
  actionItems: MeetingActionItem[];
  status: 'DRAFT' | 'FINALIZED';
  tasksSynced: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface DailyWorkLogRecord {
  id: string;
  memberId: string;
  memberName: string;
  memberType: MemberType;
  workDate: string;
  workMode: 'OFFICE' | 'REMOTE' | 'ONSITE_CLIENT';
  checkInTime: string;
  checkOutTime?: string;
  hoursWorked: number;
  projectId?: string;
  projectName?: string;
  summary: string;
  blockers?: string;
  isBillableStipend: boolean;
  stipendAmount: number;
  approvedByLead: boolean;
}

export interface CompanySubscriptionRecord {
  id: string;
  name: string;
  provider: string;
  monthlyCost: number;
  totalSeats: number;
  ownerEntity: string;
  renewalDate: string;
  status: 'ACTIVE' | 'PAUSED' | 'EXPIRED';
  assignedMemberNames: string[];
  notes?: string;
}

export interface LeaveRequestV3 {
  id: string;
  memberId: string;
  memberName: string;
  requestType: 'ANNUAL_LEAVE' | 'SICK_LEAVE' | 'WFH' | 'ONSITE_TRIP' | 'OVERTIME';
  startDate: string;
  endDate: string;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
}

export interface V3WorkspaceState {
  members: WorkspaceMember[];
  projects: WorkspaceProject[];
  tasks: WorkspaceTask[];
  meetings: MeetingMinuteRecord[];
  dailyLogs: DailyWorkLogRecord[];
  subscriptions: CompanySubscriptionRecord[];
  leaveRequests: LeaveRequestV3[];
}

@Injectable()
export class V3StoreService {
  private readonly logger = new Logger(V3StoreService.name);
  private readonly dataDir = path.resolve(process.cwd(), 'data');
  private readonly dataFile = path.join(this.dataDir, 'v3-workspace.json');
  private state: V3WorkspaceState;

  constructor() {
    this.state = this.loadOrSeed();
  }

  public newId(): string {
    return crypto.randomUUID();
  }

  public getState(): V3WorkspaceState {
    return this.state;
  }

  public persist(): void {
    try {
      if (!fs.existsSync(this.dataDir)) {
        fs.mkdirSync(this.dataDir, { recursive: true });
      }
      fs.writeFileSync(this.dataFile, JSON.stringify(this.state, null, 2), 'utf-8');
    } catch (err) {
      this.logger.warn(`Could not persist v3-workspace.json: ${(err as Error).message}`);
    }
  }

  private loadOrSeed(): V3WorkspaceState {
    try {
      if (fs.existsSync(this.dataFile)) {
        const raw = fs.readFileSync(this.dataFile, 'utf-8');
        const parsed = JSON.parse(raw) as V3WorkspaceState;
        if (parsed && Array.isArray(parsed.members) && Array.isArray(parsed.meetings)) {
          if (!Array.isArray(parsed.leaveRequests)) {
            parsed.leaveRequests = this.buildDefaultLeaves();
          }
          this.logger.log(`Loaded v3 workspace state from ${this.dataFile}`);
          return parsed;
        }
      }
    } catch (err) {
      this.logger.warn(`Fallback to default seed data: ${(err as Error).message}`);
    }

    const seeded = this.buildInitialSeed();
    this.state = seeded;
    this.persist();
    return seeded;
  }

  private buildDefaultLeaves(): LeaveRequestV3[] {
    return [
      {
        id: 'lv-001',
        memberId: 'mem-thu',
        memberName: 'Phạm Thị Thư',
        requestType: 'SICK_LEAVE',
        startDate: '2026-12-18',
        endDate: '2026-12-25',
        reason: 'Điều trị bệnh tại bệnh viện (đã báo cáo Ban Giám đốc).',
        status: 'APPROVED',
        createdAt: '2026-12-18T07:30:00.000Z',
      },
      {
        id: 'lv-002',
        memberId: 'mem-sv-02',
        memberName: 'Lê Thị Ngọc Hân',
        requestType: 'WFH',
        startDate: '2026-12-23',
        endDate: '2026-12-31',
        reason: 'Làm Remote sau khi hoàn thành 2 tháng thực tập tại văn phòng, hỗ trợ bàn giao Website Nắng Tây Ninh.',
        status: 'APPROVED',
        createdAt: '2026-12-22T09:00:00.000Z',
      },
      {
        id: 'lv-003',
        memberId: 'mem-bang',
        memberName: 'Lê Văn Bằng',
        requestType: 'ONSITE_TRIP',
        startDate: '2026-12-31',
        endDate: '2026-12-31',
        reason: 'Đi công tác bàn giao & tập huấn trực tiếp dự án Website Nắng Tây Ninh (anh Tuyến).',
        status: 'PENDING',
        createdAt: '2026-12-23T08:15:00.000Z',
      },
    ];
  }

  private buildInitialSeed(): V3WorkspaceState {
    const today = new Date().toISOString().slice(0, 10);
    return {
      members: [
        {
          id: 'mem-bao',
          code: 'MGAI-001',
          fullName: 'Đoàn Quân Bảo',
          email: 'bao.dq@megatechaiag.com',
          phone: '0858.300.789',
          role: 'DIRECTOR',
          memberType: 'FULL_TIME',
          department: 'Hội đồng quản trị',
          jobTitle: 'Chủ tịch Hội đồng quản trị',
          workMode: 'ONSITE',
          maxMenteeQuota: 5,
          status: 'ACTIVE',
        },
        {
          id: 'mem-bich',
          code: 'MGAI-002',
          fullName: 'Nguyễn Thị Bích',
          email: 'bich.nt@megatechaiag.com',
          role: 'DIRECTOR',
          memberType: 'FULL_TIME',
          department: 'Ban Giám đốc',
          jobTitle: 'Giám đốc Điều hành (CEO)',
          workMode: 'ONSITE',
          maxMenteeQuota: 4,
          status: 'ACTIVE',
        },
        {
          id: 'mem-nghi',
          code: 'MGAI-003',
          fullName: 'Đoàn Thanh Nghị',
          email: 'nghi.dt@megatechaiag.com',
          role: 'ADVISOR',
          memberType: 'PART_TIME',
          department: 'Hội đồng Khoa học',
          jobTitle: 'Cố vấn khoa học',
          workMode: 'HYBRID',
          maxMenteeQuota: 6,
          status: 'ACTIVE',
        },
        {
          id: 'mem-khanh',
          code: 'MGAI-004',
          fullName: 'Nguyễn Duy Khánh',
          email: 'khanh.nd@megatechaiag.com',
          role: 'MANAGER',
          memberType: 'FULL_TIME',
          department: 'Khối Kỹ thuật & AI',
          jobTitle: 'Trưởng nhóm Kỹ thuật & Tuyển chọn SV',
          workMode: 'ONSITE',
          maxMenteeQuota: 5,
          status: 'ACTIVE',
        },
        {
          id: 'mem-tam',
          code: 'MGAI-005',
          fullName: 'Lê Minh Tâm',
          email: 'tam.lm@megatechaiag.com',
          role: 'MANAGER',
          memberType: 'FULL_TIME',
          department: 'Khối Kỹ thuật & Dự án',
          jobTitle: 'Trưởng nhóm Dự án & Kết nối AGU',
          workMode: 'ONSITE',
          maxMenteeQuota: 5,
          status: 'ACTIVE',
        },
        {
          id: 'mem-bang',
          code: 'MGAI-006',
          fullName: 'Lê Văn Bằng',
          email: 'bang.lv@megatechaiag.com',
          role: 'MANAGER',
          memberType: 'FULL_TIME',
          department: 'Khối Kỹ thuật & AI',
          jobTitle: 'Kỹ sư Hệ thống & Triển khai',
          workMode: 'ONSITE',
          maxMenteeQuota: 4,
          status: 'ACTIVE',
        },
        {
          id: 'mem-trung',
          code: 'MGAI-007',
          fullName: 'Trần Quốc Trung',
          email: 'trung.tq@megatechaiag.com',
          role: 'STAFF',
          memberType: 'FULL_TIME',
          department: 'Khối Kỹ thuật & AI',
          jobTitle: 'Kỹ sư Phần mềm',
          workMode: 'ONSITE',
          maxMenteeQuota: 2,
          status: 'ACTIVE',
        },
        {
          id: 'mem-thu',
          code: 'MGAI-008',
          fullName: 'Phạm Thị Thư',
          email: 'thu.pt@megatechaiag.com',
          role: 'STAFF',
          memberType: 'FULL_TIME',
          department: 'Hành chính – Tài chính',
          jobTitle: 'Kế toán & Hành chính',
          workMode: 'ONSITE',
          status: 'ON_LEAVE',
        },
        {
          id: 'mem-sv-01',
          code: 'INT-2026-01',
          fullName: 'Nguyễn Minh Quân',
          email: 'quan.nm.intern@agu.edu.vn',
          role: 'INTERN',
          memberType: 'INTERN',
          department: 'Nhóm Thực tập AI – Smart Rice',
          jobTitle: 'Thực tập sinh AI / Computer Vision',
          workMode: 'ONSITE',
          mentorId: 'mem-khanh',
          status: 'ACTIVE',
          academicProfile: {
            university: 'Đại học An Giang (AGU)',
            faculty: 'Công nghệ Thông tin',
            studentCode: 'DTH225101',
            cohort: 'Đợt T11-T12/2026 (2 tháng)',
            teamGroup: 'Nhóm Đề án Smart Rice',
            internshipStartDate: '2026-11-01',
            internshipEndDate: '2026-12-31',
            voluntaryCommitment: true,
            interviewStatus: 'INTERNING',
            stipendProjectEligible: true,
            evaluationScore: 8.8,
            evaluationNote: 'Chủ động, hoàn thành tốt dataset và giao diện demo Smart Rice.',
            topicId: 'proj-smart-rice',
          },
        },
        {
          id: 'mem-sv-02',
          code: 'INT-2026-02',
          fullName: 'Lê Thị Ngọc Hân',
          email: 'han.ltn.intern@agu.edu.vn',
          role: 'INTERN',
          memberType: 'INTERN',
          department: 'Nhóm Thực tập Web – Nắng Tây Ninh',
          jobTitle: 'Thực tập sinh Frontend (Remote sau 2 tháng)',
          workMode: 'REMOTE',
          mentorId: 'mem-bang',
          status: 'ACTIVE',
          academicProfile: {
            university: 'Đại học An Giang (AGU)',
            faculty: 'Công nghệ Thông tin',
            studentCode: 'DTH225148',
            cohort: 'Đợt T09-T11/2026 (Gia hạn Remote)',
            teamGroup: 'Nhóm Dự án Website & PR Khoa',
            internshipStartDate: '2026-09-01',
            internshipEndDate: '2026-10-31',
            voluntaryCommitment: true,
            interviewStatus: 'REMOTE_EXTENDED',
            stipendProjectEligible: true,
            evaluationScore: 9.1,
            evaluationNote: 'Đã xong 2 tháng thực tập, bố trí làm remote hỗ trợ bàn giao dự án có phí.',
            topicId: 'proj-tay-ninh',
          },
        },
        {
          id: 'mem-sv-03',
          code: 'THS-2026-01',
          fullName: 'Trần Hoàng Phúc',
          email: 'phuc.th.thesis@agu.edu.vn',
          role: 'THESIS_STUDENT',
          memberType: 'THESIS_STUDENT',
          department: 'Nhóm Khóa luận Tốt nghiệp',
          jobTitle: 'Sinh viên Khóa luận (Tự nguyện)',
          workMode: 'HYBRID',
          mentorId: 'mem-tam',
          status: 'ACTIVE',
          academicProfile: {
            university: 'Đại học An Giang (AGU)',
            faculty: 'Công nghệ Thông tin',
            studentCode: 'DTH215089',
            cohort: 'Khóa luận K21 – HK1 2026-2027',
            teamGroup: 'Nhóm Nghiên cứu AI Nông nghiệp',
            internshipStartDate: '2026-10-15',
            internshipEndDate: '2027-02-15',
            voluntaryCommitment: true,
            interviewStatus: 'INTERNING',
            stipendProjectEligible: false,
            evaluationScore: 8.5,
            evaluationNote: 'Đã ký cam kết tự nguyện tuân thủ quy định chung của công ty.',
            topicId: 'proj-thesis-ai',
          },
        },
      ],
      projects: [
        {
          id: 'proj-tay-ninh',
          code: 'PRJ-TN-2026',
          name: 'Website Nắng Tây Ninh (anh Tuyến)',
          category: 'CLIENT_PROJECT',
          clientName: 'Anh Tuyến – Tây Ninh',
          leadId: 'mem-tam',
          leadName: 'Lê Minh Tâm',
          mentorId: 'mem-bang',
          mentorName: 'Lê Văn Bằng',
          memberIds: ['mem-bich', 'mem-tam', 'mem-khanh', 'mem-bang', 'mem-sv-02'],
          startDate: '2026-09-10',
          endDate: '2026-12-31',
          status: 'ACTIVE',
          progress: 92,
          budget: 59400000,
          financeNote:
            'Bảng 33tr (bổ sung 3 khoản tập huấn/chuyển giao, chia 55% đều & 45% theo tháng); chia 59,4tr & bảo trì 14,4tr cho 7 TV, gom 26,4tr hoàn trả anh Tuyến.',
          isPaidForInterns: true,
          maxStudents: 2,
          description:
            'Hoàn tất bàn giao trực tiếp cuối tháng 12 (dự kiến 31/12), chuẩn bị biên bản bàn giao, hồ sơ tập huấn gửi trước 3 ngày.',
          milestones: [
            { id: 'ms-1', title: 'Hoàn thiện hợp đồng & nghiệm thu kỹ thuật', dueDate: '2026-12-18', status: 'COMPLETED' },
            { id: 'ms-2', title: 'Gửi hồ sơ bàn giao & xác nhận tập huấn trước 3 ngày', dueDate: '2026-12-28', status: 'IN_PROGRESS' },
            { id: 'ms-3', title: 'Bàn giao & tập huấn trực tiếp tại Tây Ninh', dueDate: '2026-12-31', status: 'PENDING' },
          ],
          createdAt: '2026-09-10T08:00:00.000Z',
        },
        {
          id: 'proj-smart-rice',
          code: 'RND-SR-2026',
          name: 'Smart Rice – Hồ sơ Bản quyền, Sáng chế & Chuyển đổi DN KH&CN',
          category: 'RND_IP',
          clientName: 'Sở KH&CN An Giang',
          leadId: 'mem-bich',
          leadName: 'Nguyễn Thị Bích',
          mentorId: 'mem-khanh',
          mentorName: 'Nguyễn Duy Khánh',
          memberIds: ['mem-bich', 'mem-tam', 'mem-khanh', 'mem-bang', 'mem-sv-01'],
          startDate: '2026-11-01',
          endDate: '2027-03-31',
          status: 'ACTIVE',
          progress: 55,
          budget: 30000000,
          financeNote:
            'Đề xuất Sở KH&CN hỗ trợ kinh phí; dự phòng rủi ro công ty tự chi 30.000.000đ.',
          isPaidForInterns: true,
          maxStudents: 3,
          description:
            'Hoàn thiện hồ sơ mô tả ý tưởng, chức năng, quy trình phần mềm Smart Rice gửi anh Thành đăng ký bản quyền/sáng chế & làm căn cứ chuyển đổi Doanh nghiệp KH&CN.',
          milestones: [
            { id: 'ms-sr-1', title: 'Hoàn thiện mô tả kỹ thuật gửi anh Thành', dueDate: '2026-12-27', status: 'IN_PROGRESS' },
            { id: 'ms-sr-2', title: 'Nộp hồ sơ đề xuất Sở KH&CN & kiểm tra số bằng sáng chế tối thiểu', dueDate: '2027-01-15', status: 'PENDING' },
          ],
          createdAt: '2026-11-01T08:00:00.000Z',
        },
        {
          id: 'proj-dai-th',
          code: 'BID-TV-2026',
          name: 'Đề án Đài Truyền hình (Liên danh đấu thầu ~3 tỷ)',
          category: 'BIDDING',
          clientName: 'Đài Phát thanh & Truyền hình',
          leadId: 'mem-bich',
          leadName: 'Nguyễn Thị Bích',
          memberIds: ['mem-bich', 'mem-khanh', 'mem-bang'],
          startDate: '2026-12-19',
          endDate: '2027-02-28',
          status: 'PLANNING',
          progress: 20,
          budget: 3000000000,
          financeNote: 'Liên danh chia đều (VD 50-50), trích phí môi giới tối thiểu 20%.',
          isPaidForInterns: false,
          description:
            'Tìm công ty đủ năng lực tại TP.HCM để liên danh đấu thầu và khảo sát năng lực công ty đối thủ.',
          milestones: [
            { id: 'ms-tv-1', title: 'Chốt danh sách đối tác liên danh tại TP.HCM', dueDate: '2026-12-30', status: 'IN_PROGRESS' },
            { id: 'ms-tv-2', title: 'Hoàn thành báo cáo khảo sát năng lực đối thủ', dueDate: '2027-01-10', status: 'PENDING' },
          ],
          createdAt: '2026-12-19T08:00:00.000Z',
        },
        {
          id: 'proj-thesis-ai',
          code: 'THS-AI-2026',
          name: 'Đề tài Khóa luận: Nhận diện sâu bệnh lúa bằng Vision AI & RAG Tư vấn nông nghiệp',
          category: 'THESIS_TOPIC',
          clientName: 'Khoa CNTT – Đại học An Giang',
          leadId: 'mem-tam',
          leadName: 'Lê Minh Tâm',
          mentorId: 'mem-tam',
          mentorName: 'Lê Minh Tâm',
          memberIds: ['mem-tam', 'mem-sv-03'],
          startDate: '2026-10-15',
          endDate: '2027-02-15',
          status: 'ACTIVE',
          progress: 45,
          isPaidForInterns: false,
          maxStudents: 2,
          description:
            'Đề tài khóa luận tốt nghiệp gắn với hệ sinh thái Smart Rice, phục vụ nghiên cứu công ty và quảng bá thương hiệu tại Khoa CNTT.',
          milestones: [
            { id: 'ms-th-1', title: 'Nộp đề cương chi tiết (Proposal)', dueDate: '2026-11-15', status: 'COMPLETED' },
            { id: 'ms-th-2', title: 'Báo cáo tiến độ giữa kỳ & Demo mô hình AI', dueDate: '2026-12-30', status: 'IN_PROGRESS' },
            { id: 'ms-th-3', title: 'Nghiệm thu mã nguồn & Bảo vệ khóa luận', dueDate: '2027-02-10', status: 'PENDING' },
          ],
          createdAt: '2026-10-15T08:00:00.000Z',
        },
      ],
      meetings: [
        {
          id: 'mtg-2026-12-19',
          code: '12/2026/BB-MGAI',
          title:
            'V/v thông qua quy chế nội bộ, thống nhất phương án tài chính dự án anh Tuyến, kế hoạch chuyển đổi Doanh nghiệp KH&CN và phân công công tác tháng 12',
          meetingDate: '2026-12-19',
          startTime: '08:30',
          endTime: '11:00',
          location: 'Văn phòng Công ty TNHH Công nghệ Mekong Green AI (183 Hà Huy Tập, Long Xuyên, An Giang).',
          chairperson: 'Đoàn Quân Bảo, Chủ tịch hội đồng quản trị',
          directorRep: 'Bích (Giám đốc điều hành)',
          scientificAdvisor: 'Đoàn Thanh Nghị',
          secretary: 'Nguyễn Duy Khánh',
          attendees: ['Tâm', 'Khánh', 'Bằng', 'Trung'],
          absentees: ['Chị Thư (hiện đang điều trị bệnh tại bệnh viện)'],
          sections: [
            {
              title: '1. Quy chế chi tiêu nội bộ và Quy chế tổ chức, hoạt động',
              items: [
                {
                  label: 'Phương án chốt',
                  content:
                    'Thống nhất thông qua cả Quy chế chi tiêu nội bộ và Quy chế tổ chức, hoạt động để chính thức áp dụng vận hành.',
                },
              ],
            },
            {
              title: '2. Dự án Website Nắng Tây Ninh (anh Tuyến) và phương án tài chính',
              items: [
                {
                  label: 'Cơ cấu phân bổ & quyết toán (bảng 33.000.000đ)',
                  content:
                    'Rà soát và chia lại các khoản chi phí trên bảng phân bổ 33.000.000đ; bổ sung thêm 3 khoản chi phí (gồm chi phí tập huấn, chuyển giao) vào bảng quyết toán. Chia đều phần chi 55% cho các thành viên và nâng phần 45% chia đều theo tháng (tên miền trọn gói không phát sinh phí bảo trì riêng).',
                },
                {
                  label: 'Chi phí bảo trì & hoàn trả tiền anh Tuyến',
                  content:
                    'Tiền hoàn trả cho anh Tuyến lấy từ công lao động chia: thực hiện chia 59.400.000đ (theo hợp đồng) cho từng thành viên, sau đó gom lại phần dư 26.400.000đ để chi trả cho anh Tuyến. Đối với khoản hỗ trợ kỹ thuật/bảo trì (14.400.000đ), thống nhất bổ sung tên 6 thành viên còn lại để chia đều hết cho cả 7 thành viên rồi gom lại, bảo đảm đủ nguồn chi trả cho anh Tuyến.',
                },
              ],
            },
            {
              title: '3. Kế hoạch chuyển đổi lên Doanh nghiệp Khoa học và Công nghệ (KH&CN)',
              items: [
                {
                  label: 'Sản phẩm & hồ sơ',
                  content:
                    'Tham gia cuộc thi sáng tạo kỹ thuật; chọn sản phẩm Smart Rice làm hồ sơ mô tả ý tưởng, chức năng, quy trình phần mềm gửi anh Thành để đăng ký bản quyền, sáng chế và nộp hồ sơ đề xuất lên Sở KH&CN; đồng thời tiếp tục nghiên cứu thêm các đề tài khác.',
                },
                {
                  label: 'Nhân sự & rủi ro tài chính',
                  content:
                    'Bích, Tâm, Khánh, Bằng tham gia nhóm đăng ký sở hữu trí tuệ. Trường hợp tốt (Sở KH&CN duyệt) sẽ được hỗ trợ kinh phí; trường hợp xấu công ty tự chi 30.000.000đ (tận dụng nguồn dự án và trao đổi với anh Thành hỗ trợ cho nợ đến khi có kết quả).',
                },
                {
                  label: 'Điều kiện chuyển đổi',
                  content:
                    'Tìm hiểu số lượng bằng sáng chế tối thiểu cần có để đủ điều kiện chuyển đổi lên Doanh nghiệp KH&CN.',
                },
              ],
            },
            {
              title: '4. Triển khai và bàn giao các dự án hiện có (dự án anh Tuyến)',
              items: [
                {
                  label: 'Tình trạng & lịch bàn giao',
                  content:
                    'Hợp đồng dự án đã hoàn tất, chi phí chuyển phần mềm sau giải chi sẽ thu về công ty. Dự kiến chốt lịch đi bàn giao trực tiếp cuối tháng 12 (có thể kết hợp ngày 31/12 cùng chuyến đi đề tài Tây Ninh).',
                },
                {
                  label: 'Yêu cầu chuẩn bị',
                  content:
                    'Cử 1 nhân sự kỹ thuật đi cùng (Bằng, Khánh hoặc Tâm; đi tối đa 2 người). Hỏi anh Tuyến có cần hồ sơ tập huấn hay không; chuẩn bị đầy đủ biên bản bàn giao, hồ sơ/hợp đồng xác nhận; gửi trước 3 ngày và kiểm tra số lượng người tham dự để tổ chức tập huấn thực tế.',
                },
              ],
            },
            {
              title: '5. Đề án Đài Truyền hình (gói ~3 tỷ đồng)',
              items: [
                {
                  label: 'Phương án liên danh đấu thầu',
                  content:
                    'Giao Bích làm đầu mối; Khánh và Bằng tìm công ty đủ năng lực tại TP. Hồ Chí Minh để liên danh đấu thầu (chia đều cho các bên tham gia, ví dụ 50-50; trích phí môi giới tối thiểu 20%) và khảo sát năng lực công ty đối thủ.',
                },
              ],
            },
            {
              title: '6. Quản lý sinh viên thực tập, khóa luận và tài khoản công ty',
              items: [
                {
                  label: 'Tổ chức đội nhóm & bồi dưỡng',
                  content:
                    'Phân loại sinh viên, tách lớp và chia đội nhóm theo đề án; ưu tiên sinh viên phục vụ đề án công ty và hỗ trợ khoa để quảng bá (PR) công ty. Sinh viên làm dự án có phí được chấm công bồi dưỡng (tiền chuyển qua Trưởng nhóm để chia lại).',
                },
                {
                  label: 'Thời hạn, remote & khóa luận',
                  content:
                    'Sinh viên thực tập đủ 2 tháng sẽ kết thúc theo quy định; bố trí làm online tại nhà (remote) khi có nhu cầu hoặc nếu tiếp tục làm việc. Sinh viên làm khóa luận tham gia trên tinh thần tự nguyện (đồng ý theo quy định chung thì hướng dẫn, không thì thôi).',
                },
                {
                  label: 'Mua tài khoản AI doanh nghiệp',
                  content:
                    'Mua đứng danh nghĩa công ty cấp phát cho nhân sự sử dụng (không đứng tên cá nhân nhân viên), chi phí 300.000đ/tháng cho 10 người.',
                },
                {
                  label: 'Tuyển chọn & quy định hướng dẫn',
                  content:
                    'Khánh tổ chức phỏng vấn tìm sinh viên giỏi; Tâm hỏi cô Tuyền (AGU) quy định số lượng sinh viên tối đa 1 người được hướng dẫn.',
                },
              ],
            },
          ],
          actionItems: [
            {
              stt: 1,
              taskTitle: 'Quyết toán dự án Website Nắng Tây Ninh & hoàn trả anh Tuyến',
              assignees: 'Thầy, Tâm & nhóm 7 TV',
              deadline: '2026-12-28',
              expectedResult:
                'Chia lại bảng 33 triệu, bổ sung 3 chi phí (tập huấn, chuyển giao); chia 55%, nâng 45% chia theo tháng; chia 59,4 triệu & bảo trì 14,4 triệu cho 7 TV, gom 26,4 triệu trả anh Tuyến.',
              projectId: 'proj-tay-ninh',
              syncedTaskId: 'task-mtg-1',
            },
            {
              stt: 2,
              taskTitle: 'Chuẩn bị bàn giao & tập huấn trực tiếp cho anh Tuyến',
              assignees: 'Bích / Thầy & 1 KT (Bằng, Khánh hoặc Tâm)',
              deadline: '2026-12-28',
              expectedResult:
                'Chốt lịch cuối tháng 12 (dự kiến 31/12); hỏi anh Tuyến về HS tập huấn; gửi HS bàn giao, xác nhận trước 3 ngày.',
              projectId: 'proj-tay-ninh',
              syncedTaskId: 'task-mtg-2',
            },
            {
              stt: 3,
              taskTitle: 'Hồ sơ đăng ký bản quyền, sáng chế Smart Rice & chuyển đổi DN KH&CN',
              assignees: 'Bích, Tâm, Khánh, Bằng',
              deadline: '2026-12-30',
              expectedResult:
                'Hoàn thiện mô tả Smart Rice gửi anh Thành đăng ký bản quyền, nộp Sở KH&CN; nghiên cứu thêm đề tài; tìm hiểu số lượng bằng sáng chế cần thiết.',
              projectId: 'proj-smart-rice',
              syncedTaskId: 'task-mtg-3',
            },
            {
              stt: 4,
              taskTitle: 'Liên danh đấu thầu Đề án Đài Truyền hình',
              assignees: 'Bích (đầu mối), Khánh, Bằng',
              deadline: '2027-01-05',
              expectedResult:
                'Tìm công ty đủ năng lực tại TP.HCM liên danh đấu thầu (chia đều, môi giới tối thiểu 20%); khảo sát công ty đối thủ.',
              projectId: 'proj-dai-th',
              syncedTaskId: 'task-mtg-4',
            },
            {
              stt: 5,
              taskTitle: 'Chia nhóm thực tập, chấm công & làm remote',
              assignees: 'Các Trưởng nhóm (Lead)',
              deadline: '2026-12-26',
              expectedResult:
                'Tách lớp, lập đội nhóm theo đề án; chấm công bồi dưỡng dự án có phí; bố trí làm remote sau 2 tháng thực tập.',
              syncedTaskId: 'task-mtg-5',
            },
            {
              stt: 6,
              taskTitle: 'Phỏng vấn tuyển chọn sinh viên giỏi',
              assignees: 'Khánh',
              deadline: '2026-12-29',
              expectedResult:
                'Tổ chức phỏng vấn, tuyển chọn sinh viên đạt yêu cầu bổ sung cho các dự án của công ty.',
              syncedTaskId: 'task-mtg-6',
            },
            {
              stt: 7,
              taskTitle: 'Hỏi quy định số lượng sinh viên hướng dẫn tối đa',
              assignees: 'Tâm',
              deadline: '2026-12-26',
              expectedResult:
                'Liên hệ cô Tuyền (AGU) để nắm quy định số lượng tối đa/người hướng dẫn làm căn cứ phân bổ.',
              syncedTaskId: 'task-mtg-7',
            },
            {
              stt: 8,
              taskTitle: 'Mua gói tài khoản AI đứng tên công ty',
              assignees: 'Quản lý / Công ty',
              deadline: '2026-12-25',
              expectedResult:
                'Mua gói doanh nghiệp 300.000đ/tháng (10 người), đứng tên công ty và cấp phát tài khoản cho nhân sự.',
              syncedTaskId: 'task-mtg-8',
            },
          ],
          status: 'FINALIZED',
          tasksSynced: true,
          createdAt: '2026-12-19T11:30:00.000Z',
          updatedAt: '2026-12-19T11:30:00.000Z',
        },
      ],
      tasks: [
        {
          id: 'task-mtg-1',
          title: 'Quyết toán dự án Website Nắng Tây Ninh & hoàn trả anh Tuyến',
          description:
            'Chia lại bảng 33 triệu, bổ sung 3 chi phí (tập huấn, chuyển giao); chia 55%, nâng 45% chia theo tháng; gom 26,4 triệu trả anh Tuyến.',
          projectId: 'proj-tay-ninh',
          projectName: 'Website Nắng Tây Ninh (anh Tuyến)',
          assigneeName: 'Thầy, Tâm & nhóm 7 TV',
          deadline: '2026-12-28',
          priority: 'URGENT',
          status: 'IN_PROGRESS',
          sourceType: 'MEETING',
          sourceMeetingId: 'mtg-2026-12-19',
          sourceMeetingCode: '12/2026/BB-MGAI',
          createdAt: '2026-12-19T11:30:00.000Z',
          updatedAt: '2026-12-23T08:00:00.000Z',
        },
        {
          id: 'task-mtg-2',
          title: 'Chuẩn bị bàn giao & tập huấn trực tiếp cho anh Tuyến',
          description:
            'Chốt lịch cuối tháng 12 (dự kiến 31/12); hỏi anh Tuyến về HS tập huấn; gửi HS bàn giao, xác nhận trước 3 ngày.',
          projectId: 'proj-tay-ninh',
          projectName: 'Website Nắng Tây Ninh (anh Tuyến)',
          assigneeName: 'Bích / Thầy & 1 KT (Bằng, Khánh hoặc Tâm)',
          deadline: '2026-12-28',
          priority: 'HIGH',
          status: 'IN_PROGRESS',
          sourceType: 'MEETING',
          sourceMeetingId: 'mtg-2026-12-19',
          sourceMeetingCode: '12/2026/BB-MGAI',
          createdAt: '2026-12-19T11:30:00.000Z',
          updatedAt: '2026-12-23T08:00:00.000Z',
        },
        {
          id: 'task-mtg-3',
          title: 'Hồ sơ đăng ký bản quyền, sáng chế Smart Rice & chuyển đổi DN KH&CN',
          description:
            'Hoàn thiện mô tả Smart Rice gửi anh Thành đăng ký bản quyền, nộp Sở KH&CN; tìm hiểu số lượng bằng sáng chế cần thiết.',
          projectId: 'proj-smart-rice',
          projectName: 'Smart Rice – Hồ sơ Bản quyền, Sáng chế & Chuyển đổi DN KH&CN',
          assigneeName: 'Bích, Tâm, Khánh, Bằng',
          deadline: '2026-12-30',
          priority: 'HIGH',
          status: 'TODO',
          sourceType: 'MEETING',
          sourceMeetingId: 'mtg-2026-12-19',
          sourceMeetingCode: '12/2026/BB-MGAI',
          createdAt: '2026-12-19T11:30:00.000Z',
          updatedAt: '2026-12-23T08:00:00.000Z',
        },
        {
          id: 'task-mtg-4',
          title: 'Liên danh đấu thầu Đề án Đài Truyền hình',
          description:
            'Tìm công ty đủ năng lực tại TP.HCM liên danh đấu thầu (chia đều, môi giới tối thiểu 20%); khảo sát công ty đối thủ.',
          projectId: 'proj-dai-th',
          projectName: 'Đề án Đài Truyền hình (Liên danh đấu thầu ~3 tỷ)',
          assigneeName: 'Bích (đầu mối), Khánh, Bằng',
          deadline: '2027-01-05',
          priority: 'HIGH',
          status: 'TODO',
          sourceType: 'MEETING',
          sourceMeetingId: 'mtg-2026-12-19',
          sourceMeetingCode: '12/2026/BB-MGAI',
          createdAt: '2026-12-19T11:30:00.000Z',
          updatedAt: '2026-12-23T08:00:00.000Z',
        },
        {
          id: 'task-mtg-5',
          title: 'Chia nhóm thực tập, chấm công & làm remote',
          description:
            'Tách lớp, lập đội nhóm theo đề án; chấm công bồi dưỡng dự án có phí; bố trí làm remote sau 2 tháng thực tập.',
          assigneeName: 'Các Trưởng nhóm (Lead)',
          deadline: '2026-12-26',
          priority: 'MEDIUM',
          status: 'REVIEW',
          sourceType: 'MEETING',
          sourceMeetingId: 'mtg-2026-12-19',
          sourceMeetingCode: '12/2026/BB-MGAI',
          createdAt: '2026-12-19T11:30:00.000Z',
          updatedAt: '2026-12-23T08:00:00.000Z',
        },
        {
          id: 'task-mtg-6',
          title: 'Phỏng vấn tuyển chọn sinh viên giỏi',
          description:
            'Tổ chức phỏng vấn, tuyển chọn sinh viên đạt yêu cầu bổ sung cho các dự án của công ty.',
          assigneeName: 'Khánh',
          deadline: '2026-12-29',
          priority: 'MEDIUM',
          status: 'TODO',
          sourceType: 'MEETING',
          sourceMeetingId: 'mtg-2026-12-19',
          sourceMeetingCode: '12/2026/BB-MGAI',
          createdAt: '2026-12-19T11:30:00.000Z',
          updatedAt: '2026-12-23T08:00:00.000Z',
        },
        {
          id: 'task-mtg-7',
          title: 'Hỏi quy định số lượng sinh viên hướng dẫn tối đa',
          description:
            'Liên hệ cô Tuyền (AGU) để nắm quy định số lượng tối đa/người hướng dẫn làm căn cứ phân bổ.',
          assigneeName: 'Tâm',
          deadline: '2026-12-26',
          priority: 'MEDIUM',
          status: 'DONE',
          sourceType: 'MEETING',
          sourceMeetingId: 'mtg-2026-12-19',
          sourceMeetingCode: '12/2026/BB-MGAI',
          createdAt: '2026-12-19T11:30:00.000Z',
          updatedAt: '2026-12-23T08:00:00.000Z',
        },
        {
          id: 'task-mtg-8',
          title: 'Mua gói tài khoản AI đứng tên công ty',
          description:
            'Mua gói doanh nghiệp 300.000đ/tháng (10 người), đứng tên công ty và cấp phát tài khoản cho nhân sự.',
          assigneeName: 'Quản lý / Công ty',
          deadline: '2026-12-25',
          priority: 'HIGH',
          status: 'DONE',
          sourceType: 'MEETING',
          sourceMeetingId: 'mtg-2026-12-19',
          sourceMeetingCode: '12/2026/BB-MGAI',
          createdAt: '2026-12-19T11:30:00.000Z',
          updatedAt: '2026-12-23T08:00:00.000Z',
        },
      ],
      dailyLogs: [
        {
          id: 'log-001',
          memberId: 'mem-sv-01',
          memberName: 'Nguyễn Minh Quân',
          memberType: 'INTERN',
          workDate: today,
          workMode: 'OFFICE',
          checkInTime: '08:05',
          checkOutTime: '17:10',
          hoursWorked: 8,
          projectId: 'proj-smart-rice',
          projectName: 'Smart Rice – Hồ sơ Bản quyền, Sáng chế & Chuyển đổi DN KH&CN',
          summary: 'Hoàn thiện bộ ảnh mẫu bệnh đạo ôn lúa và vẽ sơ đồ luồng xử lý cho hồ sơ mô tả Smart Rice.',
          blockers: 'Cần Mentor Khánh duyệt lại mục 3.2 mô tả thuật toán.',
          isBillableStipend: true,
          stipendAmount: 150000,
          approvedByLead: true,
        },
        {
          id: 'log-002',
          memberId: 'mem-sv-02',
          memberName: 'Lê Thị Ngọc Hân',
          memberType: 'INTERN',
          workDate: today,
          workMode: 'REMOTE',
          checkInTime: '08:30',
          checkOutTime: '16:45',
          hoursWorked: 7.25,
          projectId: 'proj-tay-ninh',
          projectName: 'Website Nắng Tây Ninh (anh Tuyến)',
          summary: 'Cập nhật tài liệu hướng dẫn sử dụng quản trị Website Nắng Tây Ninh chuẩn bị bàn giao ngày 31/12.',
          isBillableStipend: true,
          stipendAmount: 150000,
          approvedByLead: false,
        },
        {
          id: 'log-003',
          memberId: 'mem-sv-03',
          memberName: 'Trần Hoàng Phúc',
          memberType: 'THESIS_STUDENT',
          workDate: today,
          workMode: 'OFFICE',
          checkInTime: '13:30',
          checkOutTime: '17:30',
          hoursWorked: 4,
          projectId: 'proj-thesis-ai',
          projectName: 'Đề tài Khóa luận: Nhận diện sâu bệnh lúa bằng Vision AI & RAG Tư vấn nông nghiệp',
          summary: 'Chạy thử nghiệm mô hình YOLOv8 trên tập dữ liệu lúa An Giang, đạt mAP@50 = 87.4%.',
          isBillableStipend: false,
          stipendAmount: 0,
          approvedByLead: true,
        },
      ],
      subscriptions: [
        {
          id: 'sub-ai-01',
          name: 'Gói Tài khoản AI Doanh nghiệp (10 Nhân sự)',
          provider: 'AI Enterprise Suite',
          monthlyCost: 300000,
          totalSeats: 10,
          ownerEntity: 'Công ty TNHH Công nghệ Mekong Green AI',
          renewalDate: '2027-01-20',
          status: 'ACTIVE',
          assignedMemberNames: [
            'Đoàn Quân Bảo',
            'Nguyễn Thị Bích',
            'Đoàn Thanh Nghị',
            'Nguyễn Duy Khánh',
            'Lê Minh Tâm',
            'Lê Văn Bằng',
            'Trần Quốc Trung',
            'Nguyễn Minh Quân',
          ],
          notes:
            'Đứng danh nghĩa Công ty TNHH Công nghệ Mekong Green AI cấp phát cho nhân sự, không đứng tên cá nhân (theo BB họp 19/12/2026).',
        },
      ],
      leaveRequests: this.buildDefaultLeaves(),
    };
  }
}
