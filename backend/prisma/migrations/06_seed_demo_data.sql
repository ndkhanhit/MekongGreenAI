-- Migration 06: Seed rich initial demo data for MEGA HRIS
INSERT INTO departments (id, code, name, description) VALUES
  ('10000000-0000-0000-0000-000000000001', 'EXEC', 'Executive Board', 'Ban Giám Đốc Điều Hành'),
  ('10000000-0000-0000-0000-000000000002', 'ENG', 'Engineering', 'Khối Kỹ thuật & Phát triển Phần mềm'),
  ('10000000-0000-0000-0000-000000000003', 'HR_ADMIN', 'Human Resources', 'Phòng Nhân sự & Hành chính'),
  ('10000000-0000-0000-0000-000000000004', 'PROD', 'Product & Design', 'Khối Sản phẩm & Thiết kế UI/UX')
ON CONFLICT (code) DO NOTHING;

INSERT INTO users (
  id, employee_code, email, full_name, phone, date_of_birth, national_id,
  role, department, department_id, job_title, manager_id, dependents_count, annual_leave_quota, status
) VALUES
  (
    '00000000-0000-0000-0000-000000000001',
    'EMP-2026-0001',
    'bang.le@mekonggreen.ai',
    'Lê Văn Bằng',
    '0901234567',
    '1995-05-19',
    '079095001905',
    'ADMIN',
    'Executive Board',
    '10000000-0000-0000-0000-000000000001',
    'Chief Executive Officer (CEO)',
    NULL,
    2,
    15.0,
    'ACTIVE'
  ),
  (
    '00000000-0000-0000-0000-000000000002',
    'EMP-2026-0002',
    'minh.tran@mekonggreen.ai',
    'Trần Hoàng Minh',
    '0902345678',
    '1993-08-12',
    '079093008812',
    'MANAGER',
    'Engineering',
    '10000000-0000-0000-0000-000000000002',
    'Engineering Manager',
    '00000000-0000-0000-0000-000000000001',
    1,
    14.0,
    'ACTIVE'
  ),
  (
    '00000000-0000-0000-0000-000000000003',
    'EMP-2026-0003',
    'linh.nguyen@mekonggreen.ai',
    'Nguyễn Phương Linh',
    '0903456789',
    '1996-11-20',
    '079096001120',
    'HR',
    'Human Resources',
    '10000000-0000-0000-0000-000000000003',
    'HR & C&B Specialist',
    '00000000-0000-0000-0000-000000000001',
    1,
    12.0,
    'ACTIVE'
  ),
  (
    '00000000-0000-0000-0000-000000000004',
    'EMP-2026-0004',
    'khoa.pham@mekonggreen.ai',
    'Phạm Đăng Khoa',
    '0904567890',
    '1998-03-15',
    '079098000315',
    'EMPLOYEE',
    'Engineering',
    '10000000-0000-0000-0000-000000000002',
    'Senior Backend Engineer',
    '00000000-0000-0000-0000-000000000002',
    0,
    12.0,
    'ACTIVE'
  ),
  (
    '00000000-0000-0000-0000-000000000005',
    'EMP-2026-0005',
    'vy.vo@mekonggreen.ai',
    'Võ Thảo Vy',
    '0905678901',
    '1999-07-25',
    '079099000725',
    'EMPLOYEE',
    'Product & Design',
    '10000000-0000-0000-0000-000000000004',
    'Senior Product Designer',
    '00000000-0000-0000-0000-000000000002',
    0,
    12.0,
    'ACTIVE'
  )
ON CONFLICT (email) DO NOTHING;

INSERT INTO assigned_devices (user_id, device_name, asset_code, device_type, serial_number, assigned_date, status) VALUES
  ('00000000-0000-0000-0000-000000000001', 'MacBook Pro 16" M3 Max 64GB', 'AST-MBP-001', 'LAPTOP', 'C02X9001M3MAX', '2026-01-10', 'BORROWED'),
  ('00000000-0000-0000-0000-000000000001', 'Dell UltraSharp 27" 4K USB-C Hub', 'AST-MON-012', 'MONITOR', 'DL27U4K9981', '2026-01-10', 'BORROWED'),
  ('00000000-0000-0000-0000-000000000004', 'MacBook Pro 14" M3 Pro 36GB', 'AST-MBP-004', 'LAPTOP', 'C02X9004M3PRO', '2026-02-01', 'BORROWED')
ON CONFLICT (asset_code) DO NOTHING;

INSERT INTO contracts (
  id, contract_number, user_id, contract_type, base_salary, allowances, insurance_salary_base, probation_rate, start_date, end_date, status
) VALUES
  ('20000000-0000-0000-0000-000000000001', 'HDLD-2026-0001', '00000000-0000-0000-0000-000000000001', 'INDEFINITE', 65000000, 5000000, 46800000, 100, '2025-01-01', NULL, 'ACTIVE'),
  ('20000000-0000-0000-0000-000000000002', 'HDLD-2026-0002', '00000000-0000-0000-0000-000000000002', 'INDEFINITE', 48000000, 4000000, 46800000, 100, '2025-03-01', NULL, 'ACTIVE'),
  ('20000000-0000-0000-0000-000000000003', 'HDLD-2026-0003', '00000000-0000-0000-0000-000000000003', 'FIXED_TERM_3Y', 28000000, 2500000, 28000000, 100, '2025-06-01', '2028-06-01', 'ACTIVE'),
  ('20000000-0000-0000-0000-000000000004', 'HDLD-2026-0004', '00000000-0000-0000-0000-000000000004', 'FIXED_TERM_1Y', 38000000, 3000000, 38000000, 100, '2026-01-01', '2026-12-31', 'ACTIVE'),
  ('20000000-0000-0000-0000-000000000005', 'HDLD-2026-0005', '00000000-0000-0000-0000-000000000005', 'FIXED_TERM_1Y', 32000000, 2000000, 32000000, 100, '2026-02-01', '2027-01-31', 'ACTIVE')
ON CONFLICT (contract_number) DO NOTHING;

INSERT INTO projects (id, code, name, client_name, manager_id, start_date, end_date, status, description) VALUES
  ('30000000-0000-0000-0000-000000000001', 'PRJ-AI-01', 'Mekong Green AI Core Platform', 'MekongGreenAI Internal', '00000000-0000-0000-0000-000000000002', '2026-10-01', '2027-03-31', 'ACTIVE', 'Nền tảng AI & Data Pipeline trung tâm'),
  ('30000000-0000-0000-0000-000000000002', 'PRJ-HRIS-02', 'MEGA HRIS Enterprise Portal', 'Enterprise Corp', '00000000-0000-0000-0000-000000000002', '2026-11-01', '2027-02-28', 'ACTIVE', 'Hệ thống quản trị nhân sự & lập lịch dự án')
ON CONFLICT (code) DO NOTHING;

INSERT INTO project_schedules (id, project_id, user_id, project_role, allocation_percentage, start_date, end_date, is_billable) VALUES
  ('40000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000004', 'Lead Backend Architect', 60, '2026-10-01', '2027-01-31', TRUE),
  ('40000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000004', 'Senior Backend Engineer', 50, '2026-11-01', '2027-01-31', TRUE),
  ('40000000-0000-0000-0000-000000000003', '30000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000005', 'Lead UI/UX Designer', 50, '2026-11-01', '2027-02-28', TRUE)
ON CONFLICT (id) DO NOTHING;

INSERT INTO leave_requests (id, user_id, approver_id, request_type, start_date, end_date, total_days, overtime_hours, reason, status, slack_notified) VALUES
  ('50000000-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000000004', '00000000-0000-0000-0000-000000000002', 'ANNUAL_LEAVE', '2026-11-23', '2026-11-24', 2.0, 0, 'Nghỉ phép cá nhân giải quyết việc gia đình (đã bàn giao PR cho team)', 'PENDING', TRUE),
  ('50000000-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000000005', '00000000-0000-0000-0000-000000000002', 'OVERTIME', '2026-11-16', '2026-11-16', 0, 4.0, 'OT hoàn thiện Design System và Prototype cho bản Release v1.0', 'PENDING', TRUE)
ON CONFLICT (id) DO NOTHING;
