'use client';

import React, { useState } from 'react';
import { Cpu, ShieldCheck, ArrowRight, KeyRound, Lock } from 'lucide-react';
import { DEMO_IDENTITIES } from '../../components/layout/AppShell';
import { vnRole } from '../../lib/vn-labels';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export default function LoginPage() {
  const [isRedirecting, setIsRedirecting] = useState(false);

  const handleGoogleLogin = () => {
    setIsRedirecting(true);
    window.location.href = `${API_BASE_URL}/auth/google`;
  };

  const handleQuickIdentitySelect = (userId: string) => {
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('hris_active_user_id', userId);
      window.location.href = '/profile';
    }
  };

  return (
    <main className="min-h-screen bg-tech-grid-dark text-white flex items-center justify-center p-6">
      <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 rounded-3xl overflow-hidden border border-slate-800 bg-slate-950/90 shadow-2xl">
        {/* Cột giới thiệu bên trái */}
        <div className="lg:col-span-6 p-8 lg:p-10 border-b lg:border-b-0 lg:border-r border-slate-800 flex flex-col justify-between space-y-8 bg-gradient-to-br from-slate-950 via-indigo-950/30 to-slate-950">
          <div className="space-y-4">
            <a href="/" className="inline-flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
                <Cpu className="w-5 h-5 text-white" />
              </div>
              <div>
                <div className="font-bold text-base tracking-tight text-white">
                  MEGA.HRIS
                </div>
                <div className="text-[10px] font-mono text-cyan-400">
                  CỔNG ĐỊNH DANH DOANH NGHIỆP
                </div>
              </div>
            </a>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white leading-tight pt-2">
              Hệ thống Quản trị Nhân sự & Lập lịch Dự án Thông minh
            </h1>
            <p className="text-xs text-slate-400 leading-relaxed">
              Số hóa toàn diện quản lý hồ sơ nhân sự, chấm công mã QR động kết hợp Router WiFi & khóa thiết bị sinh trắc học, lập lịch dự án Gantt và phát hành phiếu lương PDF mã hóa.
            </p>
          </div>

          <div className="space-y-2.5 font-mono text-[11px]">
            <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
              <span className="text-slate-400 flex items-center gap-2 font-sans">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                Xác thực Google OAuth 2.0
              </span>
              <span className="text-emerald-400">HOẠT ĐỘNG</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 flex items-center justify-between">
              <span className="text-slate-400 flex items-center gap-2 font-sans">
                <Lock className="w-4 h-4 text-cyan-400" />
                Tên miền nội bộ công ty
              </span>
              <span className="text-cyan-400">@mekonggreen.ai</span>
            </div>
          </div>
        </div>

        {/* Cột đăng nhập bên phải */}
        <div className="lg:col-span-6 p-8 lg:p-10 flex flex-col justify-between space-y-6 bg-slate-950">
          <div className="space-y-5">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-indigo-400">
                UC-03 // ĐĂNG NHẬP MỘT LẦN (SSO)
              </span>
              <h2 className="text-xl font-bold text-white mt-1">
                Đăng nhập Tài khoản Doanh nghiệp
              </h2>
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isRedirecting}
              className="w-full flex items-center justify-center gap-3 px-5 py-3.5 rounded-xl bg-white hover:bg-slate-100 text-slate-950 font-semibold text-xs uppercase tracking-wider shadow-lg transition-all disabled:opacity-60"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.79-.07-1.54-.19-2.27h-11.3v4.51h6.47c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.54-5.17 3.54-8.97z"
                />
                <path
                  fill="#34A853"
                  d="M12.255 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96h-3.98v3.14C3.515 21.3 7.565 24 12.255 24z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.535 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62h-3.98a11.996 11.996 0 0 0 0 10.76l3.98-3.14z"
                />
                <path
                  fill="#EA4335"
                  d="M12.255 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C18.205 1.19 15.495 0 12.255 0 7.565 0 3.515 2.7 1.555 6.62l3.98 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                />
              </svg>
              <span>
                {isRedirecting
                  ? 'Đang chuyển hướng Google SSO...'
                  : 'Đăng nhập bằng Google Workspace'}
              </span>
            </button>

            <div className="relative py-1 flex items-center">
              <div className="flex-grow border-t border-slate-800" />
              <span className="px-3 text-[10px] font-semibold uppercase text-slate-500">
                HOẶC CHỌN NHANH TÀI KHOẢN DÙNG THỬ
              </span>
              <div className="flex-grow border-t border-slate-800" />
            </div>

            <div className="space-y-2">
              {DEMO_IDENTITIES.slice(0, 4).map((identity) => (
                <button
                  key={identity.id}
                  type="button"
                  onClick={() => handleQuickIdentitySelect(identity.id)}
                  className="w-full p-3 rounded-xl bg-slate-900/90 hover:bg-slate-900 border border-slate-800 hover:border-indigo-500/50 flex items-center justify-between text-left transition-all group"
                >
                  <div className="flex items-center gap-2.5">
                    <KeyRound className="w-3.5 h-3.5 text-cyan-400" />
                    <div>
                      <div className="text-xs font-semibold text-white">
                        {identity.fullName}
                      </div>
                      <div className="text-[10px] font-mono text-slate-400">
                        {identity.code} • {identity.title}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-slate-800 text-cyan-300">
                      {vnRole(identity.role)}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-white transition-transform group-hover:translate-x-0.5" />
                  </div>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-slate-900 flex items-center justify-between text-[10px] font-mono text-slate-500">
            <span>BẢO MẬT JWT & OAUTH 2.0</span>
            <a href="/" className="text-cyan-400 hover:underline font-sans font-semibold">
              ← Quay về Bảng Điều khiển
            </a>
          </div>
        </div>
      </div>
    </main>
  );
}
