'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Smartphone,
  ShieldAlert,
  QrCode,
  Ban,
  CheckCircle2,
  Clock,
  ExternalLink,
  Copy,
  Check,
  KeyRound,
  Lock,
} from 'lucide-react';
import { DEMO_IDENTITIES } from '../../../components/layout/AppShell';
import { vnRole, vnDepartment, vnDeviceStatus } from '../../../lib/vn-labels';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

interface EmployeeOption {
  id: string;
  employeeCode: string;
  fullName: string;
  email: string;
  department: string;
  role: string;
}

interface BoundDeviceItem {
  id: string;
  userId: string;
  deviceCredentialId: string;
  deviceName: string;
  status: 'ACTIVE' | 'REVOKED';
  registeredAt: string;
  revokedAt?: string | null;
  user: {
    id: string;
    employeeCode: string;
    fullName: string;
    email: string;
    department: string;
    role: string;
  };
  registeredByAdmin?: {
    employeeCode: string;
    fullName: string;
  } | null;
}

interface EnrollmentResult {
  enrollment_token: string;
  enrollment_qr_svg: string;
  enrollment_url: string;
  target_user_id: string;
  target_user_name: string;
  target_employee_code: string;
  expires_at: string;
  ttl_seconds: number;
}

export default function AdminDevicesPage() {
  const [activeUserId, setActiveUserId] = useState<string>(DEMO_IDENTITIES[0].id);
  const [employees, setEmployees] = useState<EmployeeOption[]>([]);
  const [selectedTargetUserId, setSelectedTargetUserId] = useState<string>('');
  const [devices, setDevices] = useState<BoundDeviceItem[]>([]);
  const [enrollment, setEnrollment] = useState<EnrollmentResult | null>(null);
  const [countdown, setCountdown] = useState<number>(0);
  const [copied, setCopied] = useState(false);
  const [rbacError, setRbacError] = useState<string | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  const loadAdminData = useCallback(async (uid: string) => {
    setRbacError(null);
    try {
      const [empRes, devRes] = await Promise.all([
        fetch(`${API_BASE_URL}/hr/employees?limit=50`, {
          headers: { 'x-user-id': uid },
        }),
        fetch(`${API_BASE_URL}/admin/devices`, {
          headers: { 'x-user-id': uid },
        }),
      ]);

      if (empRes.ok) {
        const empBody = await empRes.json();
        const list = empBody.data || [];
        setEmployees(list);
        if (list.length > 0) {
          setSelectedTargetUserId((prev) => prev || list[0].id);
        }
      }

      if (devRes.status === 403) {
        const errBody = await devRes.json().catch(() => ({}));
        setRbacError(
          errBody.message ||
            'ERR_ADMIN_ONLY: Chỉ quản trị viên (ADMIN) mới có quyền thêm hoặc thu hồi thiết bị chấm công.',
        );
        setDevices([]);
      } else if (devRes.ok) {
        const devBody = await devRes.json();
        setDevices(devBody.data || []);
      }
    } catch {
      // Ignore transient network error
    }
  }, []);

  useEffect(() => {
    const saved =
      window.localStorage.getItem('hris_active_user_id') || DEMO_IDENTITIES[0].id;
    setActiveUserId(saved);
    loadAdminData(saved);

    const onUserChanged = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.userId) {
        setActiveUserId(detail.userId);
        setEnrollment(null);
        loadAdminData(detail.userId);
      }
    };
    window.addEventListener('hris:user-changed', onUserChanged);
    return () => window.removeEventListener('hris:user-changed', onUserChanged);
  }, [loadAdminData]);

  useEffect(() => {
    if (countdown <= 0) return;
    const t = setInterval(() => {
      setCountdown((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [countdown]);

  const handleGenerateEnrollment = async () => {
    if (!selectedTargetUserId) return;
    setIsGenerating(true);
    setRbacError(null);
    setToastMsg(null);
    try {
      const res = await fetch(
        `${API_BASE_URL}/admin/users/${selectedTargetUserId}/device-enrollment`,
        {
          method: 'POST',
          headers: { 'x-user-id': activeUserId },
        },
      );
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setRbacError(body.message || `Lỗi cấp mã (${res.status})`);
        return;
      }
      setEnrollment(body);
      setCountdown(body.ttl_seconds || 300);
      setToastMsg(
        `Đã khởi tạo mã QR kích hoạt 1 lần (hết hạn sau 5 phút) cho ${body.target_user_name}.`,
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleRevoke = async (device: BoundDeviceItem) => {
    setToastMsg(null);
    setRbacError(null);
    const res = await fetch(`${API_BASE_URL}/admin/devices/${device.id}`, {
      method: 'DELETE',
      headers: { 'x-user-id': activeUserId },
    });
    const body = await res.json().catch(() => ({}));
    if (!res.ok) {
      setRbacError(body.message || 'Không thể thu hồi thiết bị.');
      return;
    }
    setToastMsg(body.message || 'Đã thu hồi thiết bị thành công.');
    await loadAdminData(activeUserId);
  };

  const formatCountdown = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <main className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Obsidian Header */}
      <div className="bg-tech-grid-dark text-white rounded-2xl p-6 border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xl">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.15em] text-rose-400">
            UC-04B // KHÓA THIẾT BỊ CHẤM CÔNG (CHỈ QUẢN TRỊ VIÊN)
          </span>
          <h1 className="text-2xl font-bold text-white mt-0.5">
            Quản lý Khóa Thiết bị Chấm công Nhân viên
          </h1>
          <p className="text-xs text-slate-400">
            Mỗi nhân viên chỉ có tối đa 01 thiết bị đang kích hoạt. Chỉ tài khoản Quản trị viên (Admin) mới được cấp mã QR kích hoạt 5 phút hoặc thu hồi thiết bị mất/đổi máy.
          </p>
        </div>

        <div className="px-4 py-2.5 rounded-xl bg-slate-900/90 border border-slate-800 text-xs flex items-center gap-2.5">
          <Lock className="w-4 h-4 text-rose-400" />
          <div>
            <div className="text-[10px] text-slate-400 uppercase">Chính sách Phân quyền</div>
            <div className="font-bold text-white">Chỉ Quản trị viên (Admin)</div>
          </div>
        </div>
      </div>

      {/* Cảnh báo phân quyền */}
      {rbacError && (
        <div className="p-5 rounded-2xl bg-rose-50 border-2 border-rose-400 text-rose-900 space-y-2 shadow-md">
          <div className="flex items-center gap-2 text-xs font-bold text-rose-700">
            <ShieldAlert className="w-5 h-5" />
            <span>TỪ CHỐI TRUY CẬP — CHỈ QUẢN TRỊ VIÊN ĐƯỢC PHÉP (HTTP 403)</span>
          </div>
          <p className="text-xs text-rose-800">{rbacError}</p>
          <p className="text-[11px] text-rose-600">
            Gợi ý thử nghiệm: Chuyển <strong>TÀI KHOẢN</strong> trên góc phải sang <strong>Lê Văn Bằng (Quản trị viên)</strong> để cấp phát/thu hồi thiết bị.
          </p>
        </div>
      )}

      {toastMsg && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2 font-medium">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Admin Enrollment Generator Panel */}
      {!rbacError && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 tech-card rounded-2xl p-6 space-y-5">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-3">
              <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                <QrCode className="w-4 h-4" />
              </div>
              <div>
                <div className="text-[10px] font-mono uppercase text-indigo-600 font-bold">
                  UC-04B.2 // CẤP MÃ QR DÙNG 1 LẦN
                </div>
                <h3 className="text-sm font-bold text-slate-900">
                  Cấp phát Mã QR Kích hoạt Thiết bị (5 phút)
                </h3>
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1.5">
                  Chọn Nhân viên cần khóa thiết bị *
                </label>
                <select
                  value={selectedTargetUserId}
                  onChange={(e) => setSelectedTargetUserId(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl"
                >
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      [{emp.employeeCode}] {emp.fullName} — {vnDepartment(emp.department)} ({vnRole(emp.role)})
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                disabled={isGenerating || !selectedTargetUserId}
                onClick={handleGenerateEnrollment}
                className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-slate-900 to-indigo-900 hover:from-indigo-600 hover:to-cyan-600 text-white text-xs font-bold uppercase tracking-wider shadow-md flex items-center justify-center gap-2 transition-all disabled:opacity-50"
              >
                <KeyRound className="w-4 h-4 text-cyan-400" />
                <span>
                  {isGenerating
                    ? 'Đang tạo mã bảo mật 256-bit...'
                    : '+ Tạo mã QR kích hoạt thiết bị (5 phút)'}
                </span>
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] text-slate-600 space-y-1">
              <div className="font-semibold text-slate-800">Quy trình bảo mật 1-1:</div>
              <p>1. Admin chọn nhân viên và tạo mã QR 1 lần (hết hạn sau 300s trên Redis).</p>
              <p>2. Nhân viên đăng nhập tài khoản của mình, quét QR và xác thực FaceID/Vân tay (WebAuthn).</p>
              <p>3. Thiết bị cũ (nếu có) tự động chuyển sang <strong>REVOKED</strong>.</p>
            </div>
          </div>

          {/* Live Enrollment QR Display Card */}
          <div className="lg:col-span-7 tech-card rounded-2xl p-6 flex flex-col justify-center">
            {enrollment ? (
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-6 items-center">
                <div className="sm:col-span-5 flex flex-col items-center space-y-3">
                  <div
                    className="p-3 bg-white rounded-2xl border-2 border-indigo-200 shadow-sm [&>svg]:w-44 [&>svg]:h-44"
                    dangerouslySetInnerHTML={{
                      __html: enrollment.enrollment_qr_svg,
                    }}
                  />
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-mono text-xs font-bold ${
                      countdown > 0
                        ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                        : 'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}
                  >
                    <Clock className="w-3.5 h-3.5" />
                    {countdown > 0
                      ? `Hết hạn sau ${formatCountdown(countdown)}`
                      : 'Mã kích hoạt đã hết hạn'}
                  </span>
                </div>

                <div className="sm:col-span-7 space-y-3">
                  <div>
                    <span className="text-[10px] uppercase text-emerald-600 font-bold">
                      MÃ KÍCH HOẠT 1 LẦN SẴN SÀNG
                    </span>
                    <h4 className="text-base font-bold text-slate-900">
                      {enrollment.target_user_name} ({enrollment.target_employee_code})
                    </h4>
                  </div>

                  <div className="p-3 rounded-xl bg-slate-950 text-cyan-300 font-mono text-[10px] break-all border border-slate-800">
                    {enrollment.enrollment_token}
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard?.writeText(enrollment.enrollment_token);
                        setCopied(true);
                        setTimeout(() => setCopied(false), 2000);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-800"
                    >
                      {copied ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      <span>{copied ? 'Đã sao chép' : 'Sao chép mã'}</span>
                    </button>

                    <a
                      href={`/devices/activate?token=${encodeURIComponent(
                        enrollment.enrollment_token,
                      )}`}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold"
                    >
                      <span>Mở trang kích hoạt thiết bị</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            ) : (
              <div className="py-12 text-center space-y-2">
                <QrCode className="w-12 h-12 text-slate-300 mx-auto" />
                <div className="text-sm font-semibold text-slate-700">
                  Chưa có phiên kích hoạt thiết bị nào đang mở
                </div>
                <p className="text-xs text-slate-400">
                  Chọn nhân viên bên trái và bấm &ldquo;Tạo mã QR kích hoạt&rdquo; để sinh mã 256-bit.
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Registered Devices Registry Table */}
      {!rbacError && (
        <div className="tech-card rounded-2xl overflow-hidden border border-slate-200/90">
          <div className="p-5 border-b border-slate-200/80 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-wider text-indigo-600 font-semibold">
                UC-04B.4 // DANH SÁCH THIẾT BỊ ĐÃ KHÓA
              </span>
              <h3 className="text-base font-bold text-slate-900">
                Danh sách Thiết bị Chấm công Đã Khóa ({devices.length})
              </h3>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-950 text-slate-300 text-[10px] font-mono uppercase tracking-wider">
                  <th className="py-3.5 px-4">NHÂN VIÊN</th>
                  <th className="py-3.5 px-4">TÊN THIẾT BỊ & CREDENTIAL ID</th>
                  <th className="py-3.5 px-4">ADMIN CẤP PHÉP</th>
                  <th className="py-3.5 px-4">TRẠNG THÁI</th>
                  <th className="py-3.5 px-4 text-right">THAO TÁC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80 text-xs">
                {devices.map((dev) => (
                  <tr key={dev.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">
                        {dev.user?.fullName}
                      </div>
                      <div className="text-[10px] font-mono text-slate-500">
                        {dev.user?.employeeCode} • {dev.user?.department}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900 flex items-center gap-1.5">
                        <Smartphone className="w-3.5 h-3.5 text-indigo-600" />
                        <span>{dev.deviceName}</span>
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 truncate max-w-xs">
                        CRED: {dev.deviceCredentialId}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[11px] text-slate-600">
                      {dev.registeredByAdmin
                        ? `${dev.registeredByAdmin.fullName} (${dev.registeredByAdmin.employeeCode})`
                        : 'SYSTEM ADMIN'}
                      <div className="text-[10px] text-slate-400">
                        {dev.registeredAt?.slice(0, 10)}
                      </div>
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                          dev.status === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        {vnDeviceStatus(dev.status)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {dev.status === 'ACTIVE' ? (
                        <button
                          type="button"
                          onClick={() => handleRevoke(dev)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-[11px] font-bold"
                        >
                          <Ban className="w-3 h-3" />
                          <span>Thu hồi thiết bị</span>
                        </button>
                      ) : (
                        <span className="text-[10px] font-mono text-slate-400">
                          Đã thu hồi {dev.revokedAt?.slice(0, 10)}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </main>
  );
}
