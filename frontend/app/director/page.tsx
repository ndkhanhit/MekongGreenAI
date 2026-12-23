'use client';

import React, { useEffect, useState } from 'react';
import {
  Briefcase,
  Users,
  GraduationCap,
  FolderKanban,
  FileText,
  Sparkles,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Download,
  ArrowRight,
  Laptop,
} from 'lucide-react';
import { v3Api } from '../../services/v3.service';

const fmtVnd = (n: number) => `${new Intl.NumberFormat('vi-VN').format(Math.round(n || 0))}đ`;

const CATEGORY_LABEL: Record<string, string> = {
  CLIENT_PROJECT: 'Dự án Khách hàng',
  INTERNAL_PROJECT: 'Dự án Nội bộ',
  BIDDING: 'Đề án Đấu thầu',
  RND_IP: 'SHTT / KH&CN',
  INTERNSHIP_TOPIC: 'Đề tài Thực tập',
  THESIS_TOPIC: 'Đề tài Khóa luận',
};

export default function DirectorDashboardPage() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const res = await v3Api.getDashboard();
      setData(res);
      setError(null);
    } catch (e: any) {
      setError(e.message || 'Không thể tải dữ liệu Dashboard Giám đốc');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    const onRefresh = () => load();
    window.addEventListener('mgai:data-updated', onRefresh);
    return () => window.removeEventListener('mgai:data-updated', onRefresh);
  }, []);

  const markTaskDone = async (taskId: string) => {
    await v3Api.updateTask(taskId, { status: 'DONE' });
    load();
  };

  if (loading) {
    return (
      <div className="p-8 text-sm text-slate-500">
        Đang tải Trung tâm Điều hành Giám đốc Mekong Green AI...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-8">
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error || 'Lỗi kết nối API Backend (:4000)'}
        </div>
      </div>
    );
  }

  const s = data.summary;

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      {/* Banner — Mekong Green AI Navy & Emerald */}
      <div className="rounded-2xl bg-gradient-to-r from-[#13294B] via-[#173A5E] to-[#0D6E4F] text-white p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 text-[11px] font-semibold tracking-wide text-emerald-200 bg-white/10 px-3 py-1 rounded-full mb-2">
            <Briefcase className="w-3.5 h-3.5" />
            Công ty TNHH Công nghệ Mekong Green AI
          </div>
          <h1 className="text-2xl font-bold tracking-tight">
            Tổng quan Điều hành Công ty
          </h1>
          <p className="text-xs text-slate-200 mt-1">
            Quản lý tập trung Dự án, Đề tài Thực tập & Khóa luận, Chấm công, Biên bản họp (BB-MGAI) và Tài khoản AI.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href="/meetings"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold text-xs transition"
          >
            <FileText className="w-4 h-4" />
            Soạn Biên bản họp
          </a>
          <a
            href="/attendance"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white font-semibold text-xs transition"
          >
            <Clock className="w-4 h-4" />
            Chấm công & Đơn từ
          </a>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="tech-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Nhân sự & Sinh viên</span>
            <Users className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-3xl font-bold mt-2 text-slate-900">{s.totalMembers}</div>
          <div className="mt-2 flex flex-wrap gap-1.5 text-[11px]">
            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700">
              Chính thức: {s.staffCount}
            </span>
            <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700">
              TTS: {s.internCount}
            </span>
            <span className="px-2 py-0.5 rounded bg-cyan-50 text-cyan-700">
              Khóa luận: {s.thesisCount}
            </span>
          </div>
        </div>

        <div className="tech-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Dự án & Đề tài</span>
            <FolderKanban className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-3xl font-bold mt-2 text-slate-900">{s.totalProjects}</div>
          <div className="mt-2 text-[11px] text-slate-600 flex items-center justify-between">
            <span>Đang triển khai: <b>{s.activeProjectsCount}</b></span>
            <span>Remote: <b>{s.remoteCount}</b></span>
          </div>
        </div>

        <div className="tech-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Đầu việc (Biên bản & Dự án)</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-3xl font-bold mt-2 text-slate-900">
            {s.tasksByStatus.DONE}/{s.totalTasks}
          </div>
          <div className="mt-2 flex items-center justify-between text-[11px]">
            <span className="text-emerald-700 font-medium">
              Đang làm: {s.tasksByStatus.IN_PROGRESS}
            </span>
            {s.overdueTasksCount > 0 ? (
              <span className="inline-flex items-center gap-1 text-rose-600 font-semibold">
                <AlertTriangle className="w-3.5 h-3.5" /> Trễ hạn: {s.overdueTasksCount}
              </span>
            ) : (
              <span className="text-slate-500">Không trễ hạn</span>
            )}
          </div>
        </div>

        <div className="tech-card rounded-2xl p-5">
          <div className="flex items-center justify-between text-slate-500 text-xs">
            <span>Gói AI Công ty & Bồi dưỡng SV</span>
            <Sparkles className="w-4 h-4 text-violet-600" />
          </div>
          <div className="text-3xl font-bold mt-2 text-slate-900">
            {s.aiSeats.used}/{s.aiSeats.total}{' '}
            <span className="text-xs font-normal text-slate-500">slot AI</span>
          </div>
          <div className="mt-2 text-[11px] text-slate-600 flex items-center justify-between">
            <span>Phí AI: <b>{fmtVnd(s.aiSeats.monthlyCost)}/th</b></span>
            <span>Bồi dưỡng: <b>{fmtVnd(s.totalStipendMonth)}</b></span>
          </div>
        </div>
      </div>

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Upcoming Tasks from Meetings & Projects */}
        <div className="lg:col-span-2 tech-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Công việc trọng tâm cần theo dõi
              </h2>
              <p className="text-xs text-slate-500">
                Tự động đồng bộ từ Bảng phân công (Mục III) của Biên bản họp và Dự án
              </p>
            </div>
            <a
              href="/projects"
              className="text-xs font-semibold text-indigo-600 hover:underline inline-flex items-center gap-1"
            >
              Xem Kanban <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="divide-y divide-slate-100">
            {data.upcomingTasks.map((t: any) => (
              <div
                key={t.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm text-slate-900">{t.title}</span>
                    {t.sourceMeetingCode && (
                      <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                        {t.sourceMeetingCode}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-500 mt-0.5">
                    Phụ trách: <b className="text-slate-700">{t.assigneeName}</b>
                    {t.deadline ? ` • Hạn: ${t.deadline}` : ''}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                      t.status === 'IN_PROGRESS'
                        ? 'bg-amber-100 text-amber-800'
                        : t.status === 'REVIEW'
                          ? 'bg-cyan-100 text-cyan-800'
                          : 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {t.status}
                  </span>
                  <button
                    onClick={() => markTaskDone(t.id)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-medium border border-emerald-200 transition"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" /> Xong
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Mentor Quotas + Recent Meetings */}
        <div className="space-y-6">
          <div className="tech-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-emerald-600" />
                Hạn mức Mentor hướng dẫn SV
              </h2>
              <a href="/academic" className="text-[11px] text-indigo-600 hover:underline">
                Chi tiết
              </a>
            </div>
            <div className="space-y-3">
              {data.mentorQuotas.map((m: any) => {
                const pct = Math.min(100, Math.round((m.currentMentees / m.maxQuota) * 100));
                return (
                  <div key={m.mentorId} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-800">{m.mentorName}</span>
                      <span className="font-mono text-slate-600">
                        {m.currentMentees}/{m.maxQuota} SV
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          pct >= 90 ? 'bg-rose-500' : pct >= 60 ? 'bg-amber-500' : 'bg-emerald-500'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    {m.menteeNames.length > 0 && (
                      <div className="text-[11px] text-slate-500 truncate">
                        Đang hướng dẫn: {m.menteeNames.join(', ')}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          <div className="tech-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <FileText className="w-4 h-4 text-indigo-600" />
                Biên bản họp gần đây
              </h2>
              <a href="/meetings" className="text-[11px] text-indigo-600 hover:underline">
                Tất cả
              </a>
            </div>
            <div className="space-y-2.5">
              {data.recentMeetings.map((m: any) => (
                <div
                  key={m.id}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5"
                >
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono font-bold text-indigo-700">{m.code}</span>
                    <span className="text-slate-500">{m.meetingDate}</span>
                  </div>
                  <div className="text-xs font-medium text-slate-800 line-clamp-2">
                    {m.title}
                  </div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[10px] text-emerald-700 font-medium">
                      {m.actionItems?.length || 0} đầu việc phân công
                    </span>
                    <a
                      href={v3Api.getMeetingDocxUrl(m.id)}
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:underline"
                    >
                      <Download className="w-3 h-3" /> Tải DOCX
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Projects Portfolio */}
      <div className="tech-card rounded-2xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Laptop className="w-4 h-4 text-indigo-600" />
            Danh mục Dự án, Đề án Đấu thầu & Đề tài Khóa luận
          </h2>
          <a href="/projects" className="text-xs font-semibold text-indigo-600 hover:underline">
            Quản lý toàn bộ →
          </a>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {data.projects.map((p: any) => (
            <div
              key={p.id}
              className="p-4 rounded-xl border border-slate-200 bg-white space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    {p.code} • {CATEGORY_LABEL[p.category] || p.category}
                  </span>
                  <h3 className="font-bold text-sm text-slate-900 mt-1">{p.name}</h3>
                </div>
                <span className="text-xs font-mono font-bold text-indigo-700">{p.progress}%</span>
              </div>
              <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500"
                  style={{ width: `${p.progress}%` }}
                />
              </div>
              <div className="text-xs text-slate-600 flex items-center justify-between flex-wrap gap-2">
                <span>Phụ trách: <b>{p.leadName}</b></span>
                {p.budget ? <span>Giá trị: <b>{fmtVnd(p.budget)}</b></span> : null}
              </div>
              {p.financeNote && (
                <p className="text-[11px] text-slate-500 bg-slate-50 p-2 rounded-lg border border-slate-100">
                  {p.financeNote}
                </p>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
