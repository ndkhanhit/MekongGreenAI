'use client';

import React, { useState, useEffect } from 'react';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  FileText,
  FolderKanban,
  Clock,
  GraduationCap,
  Users,
  ChevronRight,
  Menu,
  X,
} from 'lucide-react';
import { AiAssistantDrawer } from '../assistant/AiAssistantDrawer';

export interface DemoIdentity {
  id: string;
  code: string;
  fullName: string;
  role: string;
  department: string;
  title: string;
}

export const DEMO_IDENTITIES: DemoIdentity[] = [
  {
    id: 'mem-bao',
    code: 'MGAI-001',
    fullName: 'Đoàn Quân Bảo',
    role: 'DIRECTOR',
    department: 'Hội đồng quản trị',
    title: 'Chủ tịch HĐQT',
  },
  {
    id: 'mem-bich',
    code: 'MGAI-002',
    fullName: 'Nguyễn Thị Bích',
    role: 'DIRECTOR',
    department: 'Ban Giám đốc',
    title: 'Giám đốc Điều hành',
  },
  {
    id: 'mem-khanh',
    code: 'MGAI-004',
    fullName: 'Nguyễn Duy Khánh',
    role: 'MANAGER',
    department: 'Khối Kỹ thuật & AI',
    title: 'Trưởng nhóm Kỹ thuật',
  },
  {
    id: 'mem-tam',
    code: 'MGAI-005',
    fullName: 'Lê Minh Tâm',
    role: 'MANAGER',
    department: 'Khối Dự án',
    title: 'Trưởng nhóm Dự án',
  },
  {
    id: 'mem-sv-01',
    code: 'INT-2026-01',
    fullName: 'Nguyễn Minh Quân',
    role: 'INTERN',
    department: 'Nhóm Smart Rice',
    title: 'Thực tập sinh AI',
  },
  {
    id: 'mem-sv-03',
    code: 'THS-2026-01',
    fullName: 'Trần Hoàng Phúc',
    role: 'THESIS_STUDENT',
    department: 'Khóa luận AGU',
    title: 'Sinh viên Khóa luận',
  },
];

const NAV_GROUPS = [
  {
    group: 'Điều hành & Dự án',
    items: [
      { href: '/', label: 'Tổng quan Công ty', icon: LayoutDashboard },
      { href: '/meetings', label: 'Biên bản họp', icon: FileText },
      { href: '/projects', label: 'Dự án & Công việc', icon: FolderKanban },
    ],
  },
  {
    group: 'Nhân sự & Đào tạo',
    items: [
      { href: '/attendance', label: 'Chấm công & Đơn từ', icon: Clock },
      { href: '/academic', label: 'Thực tập & Khóa luận', icon: GraduationCap },
      { href: '/members', label: 'Thành viên & Gói AI', icon: Users },
    ],
  },
];

const ALL_NAV_ITEMS = NAV_GROUPS.flatMap((g) => g.items);

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const pathname = usePathname() || '/';
  const [activeUserId, setActiveUserId] = useState<string>(DEMO_IDENTITIES[0].id);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem('mgai_active_user_id');
    if (saved && DEMO_IDENTITIES.some((u) => u.id === saved)) {
      setActiveUserId(saved);
    }
  }, []);

  const handleIdentityChange = (nextId: string) => {
    setActiveUserId(nextId);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('mgai_active_user_id', nextId);
      window.dispatchEvent(new CustomEvent('hris:user-changed', { detail: { userId: nextId } }));
    }
  };

  const activeIdentity =
    DEMO_IDENTITIES.find((u) => u.id === activeUserId) || DEMO_IDENTITIES[0];

  const activeNav =
    ALL_NAV_ITEMS.find((item) =>
      item.href === '/'
        ? pathname === '/' || pathname === '/director'
        : pathname.startsWith(item.href),
    ) || ALL_NAV_ITEMS[0];

  if (pathname === '/login') {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-slate-900">
      {/* Sidebar — Mekong Green AI Deep Navy & Emerald */}
      <aside className="print:hidden hidden lg:flex lg:w-64 flex-col fixed inset-y-0 left-0 z-40 bg-[#13294B] text-slate-200 border-r border-slate-800/60 select-none">
        {/* Brand */}
        <div className="h-16 px-5 flex items-center gap-3 border-b border-white/10">
          <a href="/" className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center shadow-md shadow-emerald-900/30 font-black text-white text-sm tracking-tight">
              MG
            </div>
            <div>
              <div className="font-bold text-sm text-white leading-tight">Mekong Green AI</div>
              <div className="text-[11px] text-emerald-300/90 font-medium">
                Quản trị Nội bộ
              </div>
            </div>
          </a>
        </div>

        {/* Navigation Groups */}
        <div className="flex-1 px-3 py-5 space-y-6 overflow-y-auto">
          {NAV_GROUPS.map((grp) => (
            <div key={grp.group}>
              <div className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                {grp.group}
              </div>
              <nav className="space-y-1">
                {grp.items.map((item) => {
                  const Icon = item.icon;
                  const isActive =
                    item.href === '/'
                      ? pathname === '/' || pathname === '/director'
                      : pathname.startsWith(item.href);

                  return (
                    <a
                      key={item.href}
                      href={item.href}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-medium transition-all ${
                        isActive
                          ? 'bg-emerald-500/20 text-white border border-emerald-400/30 shadow-sm'
                          : 'text-slate-300 hover:text-white hover:bg-white/5 border border-transparent'
                      }`}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isActive ? 'text-emerald-400' : 'text-slate-400'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </a>
                  );
                })}
              </nav>
            </div>
          ))}
        </div>

        {/* Active Account Footer */}
        <div className="p-4 border-t border-white/10 bg-[#0F213D]">
          <div className="text-xs font-semibold text-white truncate">
            {activeIdentity.fullName}
          </div>
          <div className="text-[11px] text-slate-400 truncate">{activeIdentity.title}</div>
          <div className="text-[10px] text-emerald-400 mt-1 font-medium">
            {activeIdentity.code} • {activeIdentity.department}
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="print:hidden fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-64 bg-[#13294B] text-white flex flex-col p-4 space-y-5 z-10">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <span className="font-bold text-sm text-emerald-400">Mekong Green AI</span>
              <button onClick={() => setMobileMenuOpen(false)}>
                <X className="w-5 h-5 text-slate-300" />
              </button>
            </div>
            {NAV_GROUPS.map((grp) => (
              <div key={grp.group} className="space-y-1">
                <div className="text-[10px] uppercase tracking-wider text-slate-400 px-2">
                  {grp.group}
                </div>
                {grp.items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <a
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-white/10"
                    >
                      <Icon className="w-4 h-4 text-emerald-400" />
                      {item.label}
                    </a>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 lg:pl-64 print:pl-0 flex flex-col min-w-0">
        <header className="print:hidden sticky top-0 z-30 h-16 bg-white/95 backdrop-blur border-b border-slate-200 px-5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg hover:bg-slate-100 text-slate-700"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-slate-400 hidden sm:inline font-medium">
                Mekong Green AI
              </span>
              <ChevronRight className="w-4 h-4 text-slate-300 hidden sm:inline" />
              <span className="font-bold text-[#13294B] truncate">{activeNav.label}</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
              <span className="text-[11px] text-slate-500 hidden md:inline">Vai trò test:</span>
              <select
                value={activeUserId}
                onChange={(e) => handleIdentityChange(e.target.value)}
                className="bg-transparent text-xs font-semibold text-[#13294B] focus:outline-none cursor-pointer"
              >
                {DEMO_IDENTITIES.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.fullName} — {u.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </header>

        <main className="flex-1 pb-20 lg:pb-6">{children}</main>

        {/* Mobile Bottom Tab Bar (Easy 1-thumb navigation on phones) */}
        <nav className="print:hidden lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 px-1 py-1.5 grid grid-cols-5 gap-0.5 shadow-lg">
          {[
            { href: '/', label: 'Tổng quan', icon: LayoutDashboard },
            { href: '/meetings', label: 'Biên bản', icon: FileText },
            { href: '/projects', label: 'Dự án', icon: FolderKanban },
            { href: '/attendance', label: 'Chấm công', icon: Clock },
            { href: '/academic', label: 'Thực tập', icon: GraduationCap },
          ].map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === '/'
                ? pathname === '/' || pathname === '/director'
                : pathname.startsWith(item.href);
            return (
              <a
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center py-1 rounded-lg text-[10px] font-semibold transition ${
                  isActive ? 'text-emerald-700 bg-emerald-50' : 'text-slate-500'
                }`}
              >
                <Icon className="w-4 h-4 mb-0.5" />
                <span className="truncate">{item.label}</span>
              </a>
            );
          })}
        </nav>

        {/* Global Floating AI Assistant */}
        <AiAssistantDrawer activeUserId={activeUserId} />
      </div>
    </div>
  );
};
