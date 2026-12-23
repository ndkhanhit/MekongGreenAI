export const ROLE_LABELS: Record<string, string> = {
  ADMIN: 'Quản trị viên',
  HR: 'Nhân sự',
  MANAGER: 'Quản lý',
  EMPLOYEE: 'Nhân viên',
};

export const USER_STATUS_LABELS: Record<string, string> = {
  ACTIVE: 'Đang làm việc',
  ON_LEAVE: 'Nghỉ dài hạn',
  INACTIVE: 'Tạm ngưng',
  TERMINATED: 'Đã nghỉ việc',
};

export const CONTRACT_TYPE_LABELS: Record<string, string> = {
  PROBATION: 'Thử việc',
  FIXED_TERM_1Y: 'HĐ xác định 1 năm',
  FIXED_TERM_3Y: 'HĐ xác định 3 năm',
  INDEFINITE: 'HĐ không xác định thời hạn',
  CONTRACTOR: 'Chuyên gia / CTV',
};

export const DEPARTMENT_LABELS: Record<string, string> = {
  'Executive Board': 'Ban Giám đốc',
  Engineering: 'Khối Kỹ thuật',
  'Human Resources': 'Phòng Nhân sự',
  'Product & Design': 'Sản phẩm & Thiết kế',
  'Project Management Office': 'Quản lý Dự án (PMO)',
  Operations: 'Vận hành',
};

export const ATTENDANCE_STATUS_LABELS: Record<string, string> = {
  ON_TIME: 'Đúng giờ',
  LATE: 'Đi muộn',
  EARLY_LEAVE: 'Về sớm',
  ABSENT: 'Vắng mặt',
  COMPLETED: 'Hoàn tất ca',
};

export const ATTENDANCE_METHOD_LABELS: Record<string, string> = {
  QR: 'Mã QR Động',
  WIFI: 'WiFi Công ty',
  GPS: 'Định vị GPS',
  HYBRID: 'WiFi + GPS',
  MANUAL: 'Thủ công',
};

export const LEAVE_TYPE_LABELS: Record<string, string> = {
  ANNUAL_LEAVE: 'Nghỉ phép năm',
  SICK_LEAVE: 'Nghỉ ốm',
  UNPAID_LEAVE: 'Nghỉ không lương',
  MATERNITY_LEAVE: 'Nghỉ thai sản',
  OVERTIME: 'Làm thêm giờ (OT)',
  WFH: 'Làm việc tại nhà (WFH)',
};

export const APPROVAL_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Chờ duyệt',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Đã từ chối',
  CANCELLED: 'Đã hủy',
};

export const DEVICE_STATUS_LABELS: Record<string, string> = {
  ACTIVE: 'Đang kích hoạt',
  REVOKED: 'Đã thu hồi',
};

export const PROJECT_STATUS_LABELS: Record<string, string> = {
  PLANNING: 'Đang lập kế hoạch',
  ACTIVE: 'Đang triển khai',
  ON_HOLD: 'Tạm dừng',
  COMPLETED: 'Hoàn thành',
  CANCELLED: 'Đã hủy',
};

export const PAYROLL_STATUS_LABELS: Record<string, string> = {
  DRAFT: 'Bản nháp',
  CONFIRMED: 'Đã xác nhận',
  APPROVED: 'Đã chốt sổ',
  PAID: 'Đã chi trả',
  CANCELLED: 'Đã hủy',
};

export function vnRole(role?: string): string {
  return (role && ROLE_LABELS[role]) || role || '';
}

export function vnUserStatus(status?: string): string {
  return (status && USER_STATUS_LABELS[status]) || status || '';
}

export function vnContractType(type?: string): string {
  return (type && CONTRACT_TYPE_LABELS[type]) || type || '';
}

export function vnDepartment(dept?: string): string {
  return (dept && DEPARTMENT_LABELS[dept]) || dept || '';
}

export function vnAttendanceStatus(status?: string): string {
  return (status && ATTENDANCE_STATUS_LABELS[status]) || status || '';
}

export function vnAttendanceMethod(method?: string): string {
  return (method && ATTENDANCE_METHOD_LABELS[method]) || method || '';
}

export function vnLeaveType(type?: string): string {
  return (type && LEAVE_TYPE_LABELS[type]) || type || '';
}

export function vnApprovalStatus(status?: string): string {
  return (status && APPROVAL_STATUS_LABELS[status]) || status || '';
}

export function vnDeviceStatus(status?: string): string {
  return (status && DEVICE_STATUS_LABELS[status]) || status || '';
}

export function vnProjectStatus(status?: string): string {
  return (status && PROJECT_STATUS_LABELS[status]) || status || '';
}

export function vnPayrollStatus(status?: string): string {
  return (status && PAYROLL_STATUS_LABELS[status]) || status || '';
}
