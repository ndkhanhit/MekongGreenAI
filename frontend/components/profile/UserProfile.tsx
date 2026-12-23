'use client';

import React from 'react';
import {
  ShieldCheck,
  Laptop,
  Mail,
  Phone,
  Calendar,
  CreditCard,
  GitBranch,
  FileCheck2,
  Cpu,
  Smartphone,
} from 'lucide-react';
import {
  vnRole,
  vnUserStatus,
  vnDepartment,
  vnContractType,
} from '../../lib/vn-labels';

export interface BorrowedDevice {
  id: string;
  deviceName: string;
  assetCode: string;
  deviceType: string;
  serialNumber?: string;
  assignedDate: string;
  status: string;
}

export interface UserProfileData {
  id: string;
  employeeCode: string;
  email: string;
  fullName: string;
  avatarUrl?: string;
  phone?: string;
  dateOfBirth?: string;
  nationalId?: string;
  role: string;
  department: string;
  jobTitle?: string;
  annualLeaveQuota: number;
  dependentsCount: number;
  status: string;
  manager?: {
    id: string;
    employeeCode: string;
    fullName: string;
    email: string;
    jobTitle?: string;
    department?: string;
  } | null;
  activeContract?: {
    contractNumber: string;
    contractType: string;
    baseSalary: number;
    allowances: number;
    startDate: string;
    endDate?: string;
  } | null;
  borrowedDevices: BorrowedDevice[];
  boundAttendanceDevice?: {
    id: string;
    deviceName: string;
    deviceCredentialId: string;
    status: string;
    registeredAt: string;
  } | null;
}

export interface UserProfileProps {
  profile: UserProfileData;
}

export const UserProfile: React.FC<UserProfileProps> = ({ profile }) => {
  const initials = (profile.fullName || 'NV')
    .split(' ')
    .map((p) => p[0])
    .slice(-2)
    .join('')
    .toUpperCase();

  const formatVnd = (val?: number) =>
    new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0,
    }).format(Number(val || 0));

  return (
    <div className="space-y-6">
      {/* Thẻ định danh nhân sự */}
      <div className="bg-tech-grid-dark text-white rounded-2xl border border-slate-800 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-xl">
        <div className="flex items-center gap-4">
          {profile.avatarUrl ? (
            <img
              src={profile.avatarUrl}
              alt={profile.fullName}
              className="w-16 h-16 rounded-2xl object-cover border border-cyan-400/40"
            />
          ) : (
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-cyan-500 text-white flex items-center justify-center font-mono font-bold text-xl shadow-lg shadow-indigo-500/20 border border-white/10">
              {initials}
            </div>
          )}

          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                {profile.employeeCode}
              </span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                {vnUserStatus(profile.status)}
              </span>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                Quyền hạn: {vnRole(profile.role)}
              </span>
            </div>

            <h2 className="text-2xl font-bold tracking-tight text-white">
              {profile.fullName}
            </h2>
            <p className="text-xs text-slate-300">
              {profile.jobTitle || 'Nhân viên'} •{' '}
              <strong className="text-cyan-400">
                {vnDepartment(profile.department)}
              </strong>
            </p>
          </div>
        </div>

        {/* Chỉ số cá nhân */}
        <div className="grid grid-cols-3 gap-3 font-mono">
          <div className="px-4 py-3 rounded-xl bg-slate-900/90 border border-slate-800">
            <div className="text-[10px] text-slate-400 font-sans">QUỸ PHÉP NĂM</div>
            <div className="text-lg font-bold text-cyan-400 mt-0.5">
              {profile.annualLeaveQuota} ngày
            </div>
          </div>
          <div className="px-4 py-3 rounded-xl bg-slate-900/90 border border-slate-800">
            <div className="text-[10px] text-slate-400 font-sans">NGƯỜI PHỤ THUỘC</div>
            <div className="text-lg font-bold text-white mt-0.5">
              {profile.dependentsCount} người
            </div>
          </div>
          <div className="px-4 py-3 rounded-xl bg-slate-900/90 border border-slate-800">
            <div className="text-[10px] text-slate-400 font-sans">THIẾT BỊ MƯỢN</div>
            <div className="text-lg font-bold text-emerald-400 mt-0.5">
              {profile.borrowedDevices?.length || 0}
            </div>
          </div>
        </div>
      </div>

      {/* Chi tiết hồ sơ & Danh sách thiết bị */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="tech-card rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
            <span className="text-xs uppercase tracking-wider font-bold text-slate-800 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-indigo-600" />
              01 // HỒ SƠ CÁ NHÂN & HỢP ĐỒNG LAO ĐỘNG
            </span>
            <span className="text-[10px] font-semibold text-emerald-600">
              Đã xác thực
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
              <div className="text-[10px] uppercase text-slate-400 flex items-center gap-1.5">
                <Mail className="w-3 h-3" /> Email công ty
              </div>
              <div className="font-mono font-semibold text-slate-900 mt-1 truncate">
                {profile.email}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
              <div className="text-[10px] uppercase text-slate-400 flex items-center gap-1.5">
                <Phone className="w-3 h-3" /> Số điện thoại
              </div>
              <div className="font-mono font-semibold text-slate-900 mt-1">
                {profile.phone || 'Chưa cập nhật'}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
              <div className="text-[10px] uppercase text-slate-400 flex items-center gap-1.5">
                <Calendar className="w-3 h-3" /> Ngày sinh
              </div>
              <div className="font-mono font-semibold text-slate-900 mt-1">
                {profile.dateOfBirth ? profile.dateOfBirth.slice(0, 10) : 'Chưa cập nhật'}
              </div>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70">
              <div className="text-[10px] uppercase text-slate-400 flex items-center gap-1.5">
                <CreditCard className="w-3 h-3" /> Số CCCD / CMND
              </div>
              <div className="font-mono font-semibold text-slate-900 mt-1">
                {profile.nationalId || 'Chưa cập nhật'}
              </div>
            </div>
          </div>

          {/* Quản lý trực tiếp */}
          <div className="p-3.5 rounded-xl bg-indigo-50/60 border border-indigo-100 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <GitBranch className="w-4 h-4 text-indigo-600" />
              <div>
                <div className="text-[10px] uppercase text-indigo-600 font-semibold">
                  QUẢN LÝ TRỰC TIẾP
                </div>
                <div className="text-xs font-bold text-slate-900">
                  {profile.manager
                    ? `${profile.manager.fullName} (${profile.manager.jobTitle || 'Quản lý'})`
                    : 'Báo cáo trực tiếp Ban Giám đốc'}
                </div>
              </div>
            </div>
            {profile.manager && (
              <span className="text-[11px] font-mono text-indigo-700">
                {profile.manager.employeeCode}
              </span>
            )}
          </div>

          {/* Thiết bị chấm công đã khóa */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Smartphone className="w-4 h-4 text-cyan-600" />
              <div>
                <div className="text-[10px] uppercase text-slate-500 font-semibold">
                  THIẾT BỊ CHẤM CÔNG ĐÃ KHÓA (WEBAUTHN)
                </div>
                <div className="text-xs font-bold text-slate-900">
                  {profile.boundAttendanceDevice
                    ? profile.boundAttendanceDevice.deviceName
                    : 'Chưa liên kết thiết bị chấm công (Liên hệ Admin)'}
                </div>
              </div>
            </div>
            {profile.boundAttendanceDevice && (
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                Đang kích hoạt
              </span>
            )}
          </div>

          {/* Hợp đồng hiện hành */}
          {profile.activeContract && (
            <div className="p-4 rounded-xl bg-slate-950 text-white border border-slate-800 flex items-center justify-between">
              <div className="space-y-0.5">
                <div className="text-[10px] font-mono text-cyan-400 flex items-center gap-1.5">
                  <FileCheck2 className="w-3.5 h-3.5" />
                  HỢP ĐỒNG #{profile.activeContract.contractNumber}
                </div>
                <div className="text-xs font-bold">
                  {vnContractType(profile.activeContract.contractType)}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10px] text-slate-400">LƯƠNG CB + PHỤ CẤP</div>
                <div className="text-sm font-mono font-bold text-emerald-400">
                  {formatVnd(
                    Number(profile.activeContract.baseSalary) +
                      Number(profile.activeContract.allowances || 0),
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Thiết bị IT đang mượn */}
        <div className="tech-card rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
            <span className="text-xs uppercase tracking-wider font-bold text-slate-800 flex items-center gap-2">
              <Laptop className="w-4 h-4 text-cyan-600" />
              02 // TÀI SẢN & THIẾT BỊ IT ĐANG MƯỢN ({profile.borrowedDevices?.length || 0})
            </span>
            <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-600">
              Quản lý Tài sản
            </span>
          </div>

          {!profile.borrowedDevices || profile.borrowedDevices.length === 0 ? (
            <div className="py-12 text-center text-xs text-slate-400">
              Hiện chưa ghi nhận thiết bị IT nào đang cấp phát.
            </div>
          ) : (
            <div className="space-y-3">
              {profile.borrowedDevices.map((device) => (
                <div
                  key={device.id}
                  className="p-4 rounded-xl bg-slate-50/90 border border-slate-200/90 hover:border-indigo-300 transition-all flex items-center justify-between gap-4"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-slate-900 text-cyan-400 flex items-center justify-center shrink-0">
                      <Cpu className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-sm font-bold text-slate-900 truncate">
                        {device.deviceName}
                      </div>
                      <div className="text-[11px] font-mono text-slate-500">
                        Mã TS: <strong className="text-slate-700">{device.assetCode}</strong> • Số sê-ri:{' '}
                        {device.serialNumber || 'Không có'}
                      </div>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="inline-flex px-2 py-0.5 text-[10px] font-semibold rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                      {device.deviceType === 'LAPTOP'
                        ? 'Máy tính xách tay'
                        : device.deviceType === 'MONITOR'
                        ? 'Màn hình rời'
                        : device.deviceType}
                    </span>
                    <div className="text-[10px] font-mono text-slate-400 mt-1">
                      Ngày giao: {device.assignedDate ? device.assignedDate.slice(0, 10) : ''}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
