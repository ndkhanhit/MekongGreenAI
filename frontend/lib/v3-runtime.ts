import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as crypto from 'crypto';

export interface V3State {
  members: any[];
  projects: any[];
  tasks: any[];
  meetings: any[];
  dailyLogs: any[];
  subscriptions: any[];
  leaveRequests: any[];
}

const DATA_FILE = path.join(os.tmpdir(), 'mgai-v3-workspace.json');

let cachedState: V3State | null = null;

function buildSeed(): V3State {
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
                  'Rà soát và chia lại các khoản chi phí trên bảng phân bổ 33.000.000đ; bổ sung thêm 3 khoản chi phí (gồm chi phí tập huấn, chuyển giao) vào bảng quyết toán. Chia đều phần chi 55% cho các thành viên và nâng phần 45% chia đều theo tháng.',
              },
              {
                label: 'Chi phí bảo trì & hoàn trả tiền anh Tuyến',
                content:
                  'Chia 59.400.000đ cho từng thành viên, gom phần dư 26.400.000đ chi trả cho anh Tuyến. Khoản bảo trì 14.400.000đ chia đều cho 7 thành viên rồi gom lại.',
              },
            ],
          },
          {
            title: '3. Kế hoạch chuyển đổi lên Doanh nghiệp KH&CN & Smart Rice',
            items: [
              {
                label: 'Sản phẩm & hồ sơ',
                content:
                  'Chọn sản phẩm Smart Rice làm hồ sơ mô tả ý tưởng, chức năng, quy trình gửi anh Thành đăng ký bản quyền, sáng chế và nộp Sở KH&CN.',
              },
            ],
          },
          {
            title: '4. Quản lý sinh viên thực tập, khóa luận và tài khoản AI công ty',
            items: [
              {
                label: 'Đội nhóm, Remote & Gói AI',
                content:
                  'Phân loại sinh viên theo đề án; dự án có phí được chấm công bồi dưỡng qua Trưởng nhóm; thực tập đủ 2 tháng bố trí làm Remote; mua gói AI doanh nghiệp 300.000đ/tháng (10 người) đứng tên công ty.',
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
            expectedResult: 'Chia lại bảng 33tr, chia 59,4tr & bảo trì 14,4tr, gom 26,4tr trả anh Tuyến.',
            projectId: 'proj-tay-ninh',
            syncedTaskId: 'task-mtg-1',
          },
          {
            stt: 2,
            taskTitle: 'Chuẩn bị bàn giao & tập huấn trực tiếp cho anh Tuyến',
            assignees: 'Bích / Thầy & 1 KT (Bằng, Khánh hoặc Tâm)',
            deadline: '2026-12-28',
            expectedResult: 'Chốt lịch cuối tháng 12 (dự kiến 31/12); gửi hồ sơ bàn giao trước 3 ngày.',
            projectId: 'proj-tay-ninh',
            syncedTaskId: 'task-mtg-2',
          },
          {
            stt: 3,
            taskTitle: 'Hồ sơ đăng ký bản quyền, sáng chế Smart Rice & chuyển đổi DN KH&CN',
            assignees: 'Bích, Tâm, Khánh, Bằng',
            deadline: '2026-12-30',
            expectedResult: 'Hoàn thiện mô tả Smart Rice gửi anh Thành đăng ký bản quyền, nộp Sở KH&CN.',
            projectId: 'proj-smart-rice',
            syncedTaskId: 'task-mtg-3',
          },
          {
            stt: 4,
            taskTitle: 'Liên danh đấu thầu Đề án Đài Truyền hình',
            assignees: 'Bích (đầu mối), Khánh, Bằng',
            deadline: '2027-01-05',
            expectedResult: 'Tìm công ty đủ năng lực tại TP.HCM liên danh đấu thầu; khảo sát đối thủ.',
            projectId: 'proj-dai-th',
            syncedTaskId: 'task-mtg-4',
          },
          {
            stt: 5,
            taskTitle: 'Mua gói tài khoản AI đứng tên công ty',
            assignees: 'Quản lý / Công ty',
            deadline: '2026-12-25',
            expectedResult: 'Mua gói doanh nghiệp 300.000đ/tháng (10 người), cấp phát cho nhân sự.',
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
        description: 'Chia lại bảng 33tr, chia 59,4tr & bảo trì 14,4tr, gom 26,4tr trả anh Tuyến.',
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
        description: 'Chốt lịch cuối tháng 12 (31/12); gửi hồ sơ bàn giao trước 3 ngày.',
        projectId: 'proj-tay-ninh',
        projectName: 'Website Nắng Tây Ninh (anh Tuyến)',
        assigneeName: 'Bích / Thầy & 1 KT',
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
        description: 'Hoàn thiện mô tả Smart Rice gửi anh Thành đăng ký bản quyền, nộp Sở KH&CN.',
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
        description: 'Tìm công ty đủ năng lực tại TP.HCM liên danh đấu thầu; khảo sát đối thủ.',
        projectId: 'proj-dai-th',
        projectName: 'Đề án Đài Truyền hình (Liên danh đấu thầu ~3 tỷ)',
        assigneeName: 'Bích, Khánh, Bằng',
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
        description: 'Tách lớp, lập đội nhóm theo đề án; chấm công bồi dưỡng dự án có phí.',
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
        id: 'task-mtg-8',
        title: 'Mua gói tài khoản AI đứng tên công ty',
        description: 'Mua gói doanh nghiệp 300.000đ/tháng (10 người), cấp phát cho nhân sự.',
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
        summary: 'Cập nhật tài liệu hướng dẫn quản trị Website Nắng Tây Ninh chuẩn bị bàn giao ngày 31/12.',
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
        notes: 'Đứng danh nghĩa Công ty TNHH Công nghệ Mekong Green AI cấp phát cho nhân sự, không đứng tên cá nhân.',
      },
    ],
    leaveRequests: [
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
        reason: 'Làm Remote sau khi hoàn thành 2 tháng thực tập tại văn phòng.',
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
    ],
  };
}

export function getStore(): V3State {
  if (cachedState) return cachedState;
  try {
    if (fs.existsSync(DATA_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
      if (parsed && Array.isArray(parsed.members)) {
        cachedState = parsed;
        return cachedState!;
      }
    }
  } catch {
    // ignore
  }
  cachedState = buildSeed();
  saveStore();
  return cachedState;
}

export function saveStore(): void {
  if (!cachedState) return;
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(cachedState, null, 2), 'utf-8');
  } catch {
    // ignore on read-only fs
  }
}

export function newId(): string {
  return crypto.randomUUID();
}

export function getDashboardData() {
  const state = getStore();
  const today = new Date().toISOString().slice(0, 10);
  const staff = state.members.filter(
    (m) => m.memberType === 'FULL_TIME' || m.memberType === 'PART_TIME',
  );
  const interns = state.members.filter((m) => m.memberType === 'INTERN');
  const thesis = state.members.filter((m) => m.memberType === 'THESIS_STUDENT');
  const remote = state.members.filter((m) => m.workMode === 'REMOTE');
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
  const totalAiSeats = state.subscriptions.reduce((a, s) => a + s.totalSeats, 0);
  const usedAiSeats = state.subscriptions.reduce(
    (a, s) => a + (s.assignedMemberNames?.length || 0),
    0,
  );
  const totalAiMonthlyCost = state.subscriptions.reduce(
    (a, s) => a + (s.status === 'ACTIVE' ? s.monthlyCost : 0),
    0,
  );
  const totalStipendMonth = state.dailyLogs
    .filter((l) => l.isBillableStipend)
    .reduce((a, l) => a + (l.stipendAmount || 0), 0);

  return {
    summary: {
      totalMembers: state.members.length,
      staffCount: staff.length,
      internCount: interns.length,
      thesisCount: thesis.length,
      remoteCount: remote.length,
      totalProjects: state.projects.length,
      activeProjectsCount: state.projects.filter((p) => p.status === 'ACTIVE').length,
      topicCount: state.projects.filter(
        (p) => p.category === 'INTERNSHIP_TOPIC' || p.category === 'THESIS_TOPIC',
      ).length,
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

function norm(text: string): string {
  return (text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd');
}

function findMember(text: string) {
  const n = norm(text);
  const members = getStore().members;
  const exact = members.find((m) => n.includes(norm(m.fullName)));
  if (exact) return exact;
  return members.find((m) => {
    const parts = norm(m.fullName).split(/\s+/);
    const given = parts[parts.length - 1];
    return given.length >= 2 && new RegExp(`\\b${given}\\b`).test(n);
  });
}

function findProject(text: string) {
  const n = norm(text);
  return getStore().projects.find(
    (p) =>
      n.includes(norm(p.code)) ||
      n.includes(norm(p.name)) ||
      (n.includes('tay ninh') && norm(p.name).includes('tay ninh')) ||
      (n.includes('smart rice') && norm(p.name).includes('smart rice')) ||
      (n.includes('truyen hinh') && norm(p.name).includes('truyen hinh')),
  );
}

function extractDate(text: string): string {
  const now = new Date();
  const m = text.match(/(\d{1,2})[\/\-](\d{1,2})(?:[\/\-](\d{2,4}))?/);
  if (m) {
    const d = String(Number(m[1])).padStart(2, '0');
    const mo = String(Number(m[2])).padStart(2, '0');
    const y = m[3] ? (m[3].length === 2 ? `20${m[3]}` : m[3]) : String(now.getFullYear());
    return `${y}-${mo}-${d}`;
  }
  return now.toISOString().slice(0, 10);
}

export function handleAssistantChat(message: string, activeUserId?: string) {
  const state = getStore();
  const raw = (message || '').trim();
  const n = norm(raw);
  const activeMember = state.members.find((m) => m.id === activeUserId) || state.members[0];

  if (
    n.includes('bao cao') ||
    n.includes('tong quan') ||
    n.includes('tinh hinh') ||
    n === 'hi' ||
    n.includes('xin chao')
  ) {
    const dash = getDashboardData();
    const s = dash.summary;
    const pendingLeaves = state.leaveRequests.filter((l) => l.status === 'PENDING').length;
    const top = dash.upcomingTasks
      .slice(0, 3)
      .map((t: any, i: number) => `${i + 1}. ${t.title} (${t.assigneeName} • Hạn: ${t.deadline || '--'})`)
      .join('\n');
    return {
      actionTaken: 'DASHBOARD_SUMMARY',
      reply:
        `📊 **Báo cáo nhanh Mekong Green AI hôm nay:**\n` +
        `• **Nhân sự:** ${s.totalMembers} người (${s.staffCount} chính thức, ${s.internCount} TTS, ${s.thesisCount} khóa luận, ${s.remoteCount} Remote).\n` +
        `• **Dự án & Đề tài:** ${s.activeProjectsCount}/${s.totalProjects} đang triển khai.\n` +
        `• **Công việc:** Hoàn thành ${s.tasksByStatus.DONE}/${s.totalTasks} (${s.tasksByStatus.IN_PROGRESS} đang làm).\n` +
        `• **Đơn chờ duyệt:** ${pendingLeaves} đơn • **Gói AI:** ${s.aiSeats.used}/${s.aiSeats.total} slot.\n\n` +
        `**Đầu việc ưu tiên:**\n${top}`,
      navigateTo: '/',
      suggestions: [
        'Duyệt tất cả đơn đang chờ',
        'Chấm công remote hôm nay 8 tiếng làm Smart Rice',
        'Giao việc cho Khánh rà soát hồ sơ trước 29/12',
        'Tạo biên bản họp hôm nay về bàn giao Tây Ninh',
      ],
    };
  }

  if (n.includes('duyet') && (n.includes('don') || n.includes('phep') || n.includes('tat ca'))) {
    const pending = state.leaveRequests.filter((l) => l.status === 'PENDING');
    if (pending.length === 0) {
      return { actionTaken: 'APPROVE_LEAVES', reply: '✅ Hiện không có đơn nào đang chờ duyệt.', navigateTo: '/attendance' };
    }
    pending.forEach((l) => (l.status = 'APPROVED'));
    saveStore();
    return {
      actionTaken: 'APPROVE_LEAVES',
      reply: `✅ Đã **tự động duyệt ${pending.length} đơn**:\n` + pending.map((l) => `• ${l.memberName} (${l.startDate})`).join('\n'),
      navigateTo: '/attendance',
    };
  }

  if (n.includes('cham cong') || n.includes('check in') || n.includes('nhat ky')) {
    const member = findMember(raw) || activeMember;
    const project = findProject(raw) || state.projects[0];
    const workMode = n.includes('remote') || n.includes('online') ? 'REMOTE' : n.includes('cong tac') ? 'ONSITE_CLIENT' : 'OFFICE';
    const hm = raw.match(/(\d+(?:[.,]\d+)?)\s*(?:tieng|gio|h\b)/i);
    const hours = hm ? Number(hm[1].replace(',', '.')) : 8;
    const log = {
      id: newId(),
      memberId: member.id,
      memberName: member.fullName,
      memberType: member.memberType,
      workDate: new Date().toISOString().slice(0, 10),
      workMode,
      checkInTime: '08:00',
      checkOutTime: '17:00',
      hoursWorked: hours,
      projectId: project?.id,
      projectName: project?.name,
      summary: raw,
      isBillableStipend: Boolean(project?.isPaidForInterns),
      stipendAmount: project?.isPaidForInterns ? 150000 : 0,
      approvedByLead: false,
    };
    state.dailyLogs.unshift(log);
    saveStore();
    return {
      actionTaken: 'CREATE_DAILY_LOG',
      data: log,
      reply: `✅ Đã **chấm công & lưu nhật ký** cho **${log.memberName}** (${workMode}, ${hours}h) — Dự án: **${log.projectName || 'Chung'}**.`,
      navigateTo: '/attendance',
    };
  }

  if (n.includes('bien ban') || n.includes('tao cuoc hop')) {
    const dateStr = extractDate(raw);
    const cleanTitle = raw.replace(/^(tao|soan|lap)\s+(bien ban hop|bien ban|cuoc hop)\s*(hom nay)?\s*/i, '').trim();
    const title = cleanTitle ? (cleanTitle.startsWith('V/v') ? cleanTitle : `V/v ${cleanTitle}`) : 'V/v họp giao ban định kỳ Mekong Green AI';
    const assignee = findMember(raw);
    const project = findProject(raw);
    const now = new Date();
    const id = newId();
    const code = `${String(state.meetings.length + 1).padStart(2, '0')}/${now.getFullYear()}/BB-MGAI`;
    const taskId = newId();
    const meeting = {
      id,
      code,
      title,
      meetingDate: dateStr,
      startTime: '08:30',
      endTime: '10:30',
      location: 'Văn phòng Công ty TNHH Công nghệ Mekong Green AI (183 Hà Huy Tập, Long Xuyên, An Giang).',
      chairperson: 'Đoàn Quân Bảo, Chủ tịch hội đồng quản trị',
      directorRep: 'Bích (Giám đốc điều hành)',
      scientificAdvisor: 'Đoàn Thanh Nghị',
      secretary: 'Nguyễn Duy Khánh',
      attendees: ['Bích', 'Tâm', 'Khánh', 'Bằng', 'Trung'],
      absentees: [],
      sections: [{ title: '1. Nội dung thống nhất', items: [{ label: 'Phương án chốt', content: cleanTitle || 'Triển khai kế hoạch công tác.' }] }],
      actionItems: [{ stt: 1, taskTitle: cleanTitle || 'Triển khai nội dung cuộc họp', assignees: assignee?.fullName || 'Các Trưởng nhóm', deadline: dateStr, expectedResult: 'Hoàn thành đúng hạn.', projectId: project?.id, syncedTaskId: taskId }],
      status: 'FINALIZED',
      tasksSynced: true,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    };
    state.meetings.unshift(meeting);
    state.tasks.unshift({
      id: taskId,
      title: meeting.actionItems[0].taskTitle,
      description: meeting.actionItems[0].expectedResult,
      projectId: project?.id,
      projectName: project?.name,
      assigneeName: meeting.actionItems[0].assignees,
      deadline: dateStr,
      priority: 'HIGH',
      status: 'TODO',
      sourceType: 'MEETING',
      sourceMeetingId: id,
      sourceMeetingCode: code,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
    });
    saveStore();
    return {
      actionTaken: 'CREATE_MEETING',
      data: meeting,
      downloadUrl: `/api/v1/meetings/${id}/export/docx`,
      reply: `📄 Đã **tạo Biên bản họp \`${code}\`** & đồng bộ 1 đầu việc sang Kanban!\n• Tiêu đề: **${title}**\n• Bấm nút bên dưới để tải file Word (.DOCX) ngay.`,
      navigateTo: '/meetings',
    };
  }

  if ((n.includes('cap') || n.includes('them')) && (n.includes('tai khoan ai') || n.includes('slot ai') || n.includes('goi ai'))) {
    const sub = state.subscriptions[0];
    const member = findMember(raw);
    const nameToAdd = member?.fullName || raw.replace(/.*(?:cho|them)\s+/i, '').trim() || 'Thành viên mới';
    if (sub && !sub.assignedMemberNames.includes(nameToAdd) && sub.assignedMemberNames.length < sub.totalSeats) {
      sub.assignedMemberNames.push(nameToAdd);
      saveStore();
      return {
        actionTaken: 'ASSIGN_AI_SEAT',
        reply: `✅ Đã cấp **1 slot AI công ty** cho **${nameToAdd}** (${sub.assignedMemberNames.length}/${sub.totalSeats}).`,
        navigateTo: '/members',
      };
    }
    return { reply: `ℹ️ **${nameToAdd}** đã có trong gói AI hoặc gói đã đủ suất.`, navigateTo: '/members' };
  }

  if (n.includes('giao viec') || n.includes('tao viec') || n.includes('tao task')) {
    const assignee = findMember(raw) || activeMember;
    const project = findProject(raw);
    const deadline = extractDate(raw);
    const title = raw.replace(/^(giao viec|tao viec|tao task)\s*(cho)?\s*/i, '').trim() || 'Đầu việc mới';
    const task = {
      id: newId(),
      title,
      assigneeName: assignee.fullName,
      projectId: project?.id,
      projectName: project?.name,
      deadline,
      priority: 'HIGH',
      status: 'TODO',
      sourceType: 'MANUAL',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    state.tasks.unshift(task);
    saveStore();
    return {
      actionTaken: 'CREATE_TASK',
      data: task,
      reply: `✅ Đã **giao việc mới** lên Kanban:\n• **${task.title}**\n• Phụ trách: **${task.assigneeName}** • Hạn: **${task.deadline}**`,
      navigateTo: '/projects',
    };
  }

  return {
    reply:
      `Tôi là **Trợ lý AI Mekong Green AI** — bạn chỉ cần nhắn tự nhiên:\n` +
      `• *"Báo cáo nhanh hôm nay"*\n` +
      `• *"Chấm công remote hôm nay 8 tiếng làm Smart Rice"*\n` +
      `• *"Tạo biên bản họp hôm nay về bàn giao Tây Ninh"*\n` +
      `• *"Giao việc cho Khánh hoàn thiện hồ sơ trước 29/12"*\n` +
      `• *"Duyệt tất cả đơn đang chờ"* • *"Cấp tài khoản AI cho Phúc"*`,
    suggestions: [
      'Báo cáo nhanh hôm nay',
      'Tạo biên bản họp hôm nay về bàn giao Tây Ninh',
      'Chấm công remote hôm nay 8 tiếng làm Smart Rice',
      'Duyệt tất cả đơn đang chờ',
    ],
  };
}
