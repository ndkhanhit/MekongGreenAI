# MEGA.HRIS v2.0 — Hệ thống Quản trị Nhân sự, Chấm công Bảo mật 4 Lớp & Lập lịch Dự án

**MEGA.HRIS v2.0** là nền tảng Quản trị Nhân sự, Chấm công Mã QR Động kết hợp Router WiFi & Khóa Thiết bị Phần cứng (WebAuthn/Passkey), Lập lịch Nguồn lực Dự án (Gantt) và Giải ngân Bảng lương Mã hóa toàn diện theo phong cách **Minimalist Hi-Tech Enterprise**.

Toàn bộ **5 Epics / 9 Use Cases (`UC-01` → `UC-08`, bao gồm `UC-04` v2.0 và `UC-04B` mới) / 64 hạng mục công việc** trong tài liệu đặc tả ([docs/HRIS_SRS_v2.0.pdf](./docs/HRIS_SRS_v2.0.pdf) và [docs/HRIS_Task_Tracking.xlsx](./docs/HRIS_Task_Tracking.xlsx)) đã được hiện thực hóa đầy đủ và kiểm thử tự động **100% (29/29 E2E test cases PASS)**.

---

## 1. Điểm Nổi bật Phiên bản 2.0 (SRS-HRIS-2026-02)

- **Chấm công QR Động Kiosk/TV (`UC-04`)**: Token ký mật mã **HMAC-SHA256**, lưu trên **Redis với TTL = 60 giây**, tự động xoay mã chống chụp ảnh gửi chấm công hộ từ xa.
- **Xác thực Router WiFi Công ty (`CompanyWifiGuard`)**: Đối chiếu IP thực (`X-Forwarded-For`) với bảng `wifi_configs` (`is_active = true`), hỗ trợ IP tĩnh IPv4/IPv6 và dải CIDR, chặn ngay 4G/5G (`HTTP 403 ERR_INVALID_WIFI`).
- **Khóa Thiết bị Phần cứng WebAuthn/Passkey — Chỉ Admin Cấp phép (`UC-04B`)**:
  - Chỉ tài khoản quyền **ADMIN** mới có quyền cấp mã QR kích hoạt 1 lần (`TTL = 5 phút`) hoặc thu hồi thiết bị (`REVOKED`); chặn tuyệt đối mọi role khác (`HTTP 403 ERR_ADMIN_ONLY`).
  - Nhân viên quét QR kích hoạt qua chuẩn **WebAuthn/Passkey** (`navigator.credentials.create`), thiết bị cũ tự động bị thu hồi (`REVOKED`), chặn thiết bị lạ tại `DeviceVerificationGuard` (`HTTP 403 ERR_UNBOUND_DEVICE`).
- **Bảo mật 4 Lớp, Mã hóa AES-256-GCM & Immutable Audit Logs**:
  - Mã hóa **AES-256-GCM** cho các trường tài chính nhạy cảm (`base_salary`, `gross_salary`, `net_salary`).
  - Quy trình chốt sổ kỳ lương chuẩn `DRAFT → APPROVED` (`HTTP 409 ERR_PAYROLL_LOCKED`, `HTTP 404 ERR_PAYSLIP_NOT_PUBLISHED`).
  - Ghi nhật ký kiểm toán bất biến (`audit_logs`) cho mọi thao tác nhạy cảm.

---

## 2. Công nghệ Sử dụng (Tech Stack)

| Tầng (Layer) | Công nghệ & Thư viện | Vai trò chính |
| :--- | :--- | :--- |
| **Frontend UI** | **Next.js 14 (App Router)**, React 18, TypeScript, Tailwind CSS | Giao diện Minimalist Hi-Tech, Camera QR Scanner (`jsQR`), WebAuthn API |
| **Data Visualization** | **React Flow**, Custom Gantt Matrix, Waterfall Distribution | Sơ đồ tổ chức tương tác, Gantt phân bổ nguồn lực & Phân bổ lương |
| **Backend API** | **NestJS 10**, Express, TypeScript, `class-validator` | RESTful API (`/api/v1`), RBAC Guard, `CompanyWifiGuard`, `DeviceVerificationGuard`, Cronjob |
| **Database & ORM** | **PostgreSQL 16**, **Prisma ORM 5** | 12 bảng dữ liệu quan hệ (`wifi_configs`, `user_devices`, `audit_logs`, ...) |
| **Cache & Security** | **Redis 7 (`ioredis`)**, Node `crypto` (AES-256-GCM & HMAC-SHA256) | QR TTL 60s, Enrollment Token TTL 300s, Chống spam Check-in 5 phút |
| **Auth & Document** | **Passport Google OAuth2**, `@nestjs/jwt`, **PDFKit**, `qrcode` | Google Workspace SSO, HttpOnly Refresh Cookie, QR SVG & PDF Mã hóa mật khẩu |

---

## 3. Danh mục REST API Endpoints (`/api/v1`)

| Phân hệ | Phương thức & Đường dẫn | Mô tả chức năng |
| :--- | :--- | :--- |
| **Auth / SSO (`UC-03`)** | `GET /api/v1/auth/google`, `POST /api/v1/auth/google/callback`, `POST /api/v1/auth/refresh` | Google Workspace SSO, cấp JWT ngắn hạn & HttpOnly Refresh Cookie |
| **Core HR (`UC-02`)** | `GET/POST/PUT /api/v1/hr/employees` | CRUD Nhân sự & Hợp đồng, tự động gán phòng ban, mã hóa lương AES-256 |
| **Users / Org (`UC-03`)** | `GET /api/v1/users/me`, `GET /api/v1/users/org-chart` | Profile cá nhân, tài sản IT, thiết bị WebAuthn & cây Org Chart (lọc phòng ban) |
| **QR Attendance (`UC-04`)** | `GET /api/v1/attendance/qr-token` | Sinh mã QR SVG động HMAC-SHA256 (Redis TTL 60s) cho màn hình Kiosk/TV |
| **QR Attendance (`UC-04`)** | `POST /api/v1/attendance/qr-checkin`, `POST /api/v1/attendance/qr-checkout` | Chấm công 4 lớp bảo mật, tự động tính `total_working_hours` (trừ giờ nghỉ trưa) |
| **QR Attendance (`UC-04`)** | `GET /api/v1/attendance/history` | Lịch sử chấm công cá nhân & tổng giờ làm việc |
| **WiFi Config (`UC-04.6`)** | `GET/POST/PUT/DELETE /api/v1/admin/wifi-config` | Admin/HR quản lý Whitelist Public IP/CIDR Router WiFi văn phòng |
| **Device Lock (`UC-04B`)** | `POST /api/v1/admin/users/:id/device-enrollment` | **[ADMIN ONLY]** Tạo mã QR kích hoạt 1 lần (256-bit, TTL 5 phút) |
| **Device Lock (`UC-04B`)** | `POST /api/v1/devices/bind`, `GET /api/v1/devices/my-device` | Nhân viên kích hoạt WebAuthn/Passkey & tự động thu hồi máy cũ |
| **Device Lock (`UC-04B`)** | `GET/DELETE /api/v1/admin/devices`, `GET /api/v1/admin/audit-logs` | **[ADMIN ONLY]** Quản lý, thu hồi thiết bị (`REVOKED`) & xem Audit Logs |
| **Leave & OT (`UC-05`)** | `POST /api/v1/leaves`, `PATCH /api/v1/leaves/:id/approve`, `GET /api/v1/leave/balance/:userId` | Đăng ký Nghỉ phép (`ANNUAL_LEAVE`, `WFH`, `OT`, ...), kiểm tra trùng lịch & Slack Webhook |
| **Scheduling (`UC-06`)** | `POST /api/v1/projects/:id/members`, `GET /api/v1/schedule/bench` | Phân bổ nguồn lực (HTTP 409 Over-allocation + Bench gợi ý, hỗ trợ `force_allocate`) |
| **Payroll (`UC-07`)** | `PUT /api/v1/payroll/config`, `POST /api/v1/payroll/run`, `POST /api/v1/payroll/approve`, `GET /api/v1/payroll/slips` | Cấu hình thuế/BHXH, chạy bảng lương Gross-to-Net (`DRAFT`), chốt khóa sổ (`APPROVED`) |
| **Payslip PDF (`UC-08`)** | `GET /api/v1/payroll/my-payslip`, `GET /api/v1/payroll/my-payslip/download` | Xem phiếu lương cá nhân & tải luồng PDF mã hóa mật khẩu (chỉ khi `APPROVED`/`PAID`) |

---

## 4. Các Màn hình Giao diện Frontend (12 Routes)

- `/` — **Command Center**: Tổng quan telemetry, Check-in nhanh, Đăng ký phép/OT & Phiếu lương cá nhân.
- `/attendance` — **QR Attendance & Logs (`UC-04`)**: Camera QR Scanner (`jsQR`), Kiểm tra bảo mật 4 lớp, Check-in/Check-out tính giờ & Lịch sử chấm công.
- `/kiosk` — **Kiosk / TV Mode (`UC-04.7`)**: Màn hình hiển thị mã QR động xoay mỗi 60 giây.
- `/admin/devices` — **Admin Device Lock (`UC-04B`)**: Cấp mã QR kích hoạt 5 phút & thu hồi thiết bị chấm công (chỉ `ADMIN`).
- `/devices/activate` — **Employee WebAuthn Activation (`UC-04B`)**: Quét mã kích hoạt & tạo Passkey/FaceID/Vân tay.
- `/admin/wifi` — **Admin WiFi Routers (`UC-04.6`)**: Cấu hình Whitelist Public IP/CIDR Router WiFi văn phòng.
- `/hr/employees` — **Core HR & Contracts (`UC-02`)**: Danh sách nhân viên phân trang/lọc & Form hợp đồng.
- `/profile` — **Self-Service Portal & Org Chart (`UC-03`)**: Hồ sơ cá nhân, tài sản IT & Sơ đồ tổ chức React Flow.
- `/manager/approvals` — **PM Approvals Dashboard (`UC-05`)**: Duyệt / từ chối đơn Nghỉ phép, WFH & OT.
- `/schedule` — **Resource & Gantt Matrix (`UC-06`)**: Lịch dự án Gantt, Bench Capacity & Cảnh báo Over-allocation.
- `/hr/payroll` — **Payroll Master Engine (`UC-07` & `UC-08`)**: Cấu hình thuế/BH, chạy bảng lương, chốt khóa kỳ lương & tải PDF.
- `/login` — **Zero-Trust SSO Gateway (`UC-03`)**: Đăng nhập Google Workspace SSO & chuyển đổi nhanh phiên dùng thử.

---

## 5. Hướng dẫn Khởi chạy & Kiểm thử E2E

```bash
# 1. Khởi chạy PostgreSQL 16 & Redis 7
cp .env.example .env
docker compose up -d

# 2. Cài đặt & Khởi chạy Backend API (Port 4000)
cd backend
npm install
npx prisma generate
npm run build
npm run start

# 3. Cài đặt & Khởi chạy Frontend Portal
cd ../frontend
npm install
npm run dev

# 4. Chạy bộ kiểm thử tự động toàn hệ thống (29/29 E2E tests)
cd ../backend
npm run test:e2e
```
