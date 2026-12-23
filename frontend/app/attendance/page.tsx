'use client';

import React, { useEffect, useState } from 'react';
import {
  Clock,
  CheckCircle2,
  XCircle,
  MapPin,
  Laptop,
  CalendarPlus,
  Send,
} from 'lucide-react';
import { v3Api } from '../../services/v3.service';

const fmtVnd = (n: number) => `${new Intl.NumberFormat('vi-VN').format(Math.round(n || 0))}đ`;

const LEAVE_TYPE_LABEL: Record<string, string> = {
  ANNUAL_LEAVE: 'Nghỉ phép năm',
  SICK_LEAVE: 'Nghỉ ốm / Điều trị',
  WFH: 'Làm việc từ xa (Remote)',
  ONSITE_TRIP: 'Công tác / Bàn giao KH',
  OVERTIME: 'Làm thêm giờ (OT)',
};

export default function AttendanceAndLeavesPage() {
  const [tab, setTab] = useState<'checkin' | 'leaves'>('checkin');
  const [members, setMembers] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [leaves, setLeaves] = useState<any[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const [checkinForm, setCheckinForm] = useState({
    memberId: 'mem-khanh',
    workMode: 'OFFICE' as 'OFFICE' | 'REMOTE' | 'ONSITE_CLIENT',
    projectId: 'proj-smart-rice',
    checkInTime: '08:00',
    checkOutTime: '17:00',
    hoursWorked: 8,
    summary: '',
    isBillableStipend: false,
    stipendAmount: 150000,
  });

  const [leaveForm, setLeaveForm] = useState({
    memberId: 'mem-bang',
    requestType: 'WFH',
    startDate: new Date().toISOString().slice(0, 10),
    endDate: new Date().toISOString().slice(0, 10),
    reason: '',
  });

  const loadAll = async () => {
    const [mList, pList, lList, lvList] = await Promise.all([
      v3Api.listMembers(),
      v3Api.listProjects(),
      v3Api.listDailyLogs(),
      v3Api.listLeaves(),
    ]);
    setMembers(mList);
    setProjects(pList);
    setLogs(lList);
    setLeaves(lvList);
  };

  useEffect(() => {
    loadAll();
    const onRefresh = () => loadAll();
    window.addEventListener('mgai:data-updated', onRefresh);
    return () => window.removeEventListener('mgai:data-updated', onRefresh);
  }, []);

  const handleCheckInSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await v3Api.createDailyLog(checkinForm);
    setCheckinForm({ ...checkinForm, summary: '' });
    setNotice('Đã ghi nhận chấm công & nhật ký công việc thành công!');
    loadAll();
  };

  const handleLeaveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await v3Api.createLeave(leaveForm);
    setLeaveForm({ ...leaveForm, reason: '' });
    setNotice('Đã gửi đơn xin phép / công tác / Remote thành công!');
    loadAll();
  };

  const handleLeaveDecision = async (id: string, status: 'APPROVED' | 'REJECTED') => {
    await v3Api.updateLeaveStatus(id, status);
    loadAll();
  };

  const handleApproveLog = async (id: string, current: boolean) => {
    await v3Api.approveDailyLog(id, !current);
    loadAll();
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#13294B]">Chấm công & Đơn từ nội bộ</h1>
          <p className="text-xs text-slate-500 mt-1">
            Chấm công Văn phòng / Remote / Công tác gắn liền với nhật ký dự án & duyệt đơn nghỉ phép, WFH.
          </p>
        </div>

        <div className="inline-flex rounded-xl bg-white border border-slate-200 p-1">
          <button
            onClick={() => setTab('checkin')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${
              tab === 'checkin'
                ? 'bg-[#13294B] text-white'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            Chấm công & Nhật ký ({logs.length})
          </button>
          <button
            onClick={() => setTab('leaves')}
            className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${
              tab === 'leaves'
                ? 'bg-[#13294B] text-white'
                : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            Đơn phép / Remote / Công tác ({leaves.length})
          </button>
        </div>
      </div>

      {notice && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center justify-between">
          <span>{notice}</span>
          <button onClick={() => setNotice(null)} className="text-emerald-600 font-bold">
            ×
          </button>
        </div>
      )}

      {tab === 'checkin' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleCheckInSubmit}
            className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 text-xs h-fit shadow-sm"
          >
            <h2 className="text-sm font-bold text-[#13294B] flex items-center gap-2">
              <Clock className="w-4 h-4 text-emerald-600" />
              Ghi nhận Công & Báo cáo ngày
            </h2>

            <div>
              <label className="font-semibold text-slate-600 block mb-1">Nhân sự / Sinh viên</label>
              <select
                value={checkinForm.memberId}
                onChange={(e) => setCheckinForm({ ...checkinForm, memberId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.fullName} ({m.code})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { key: 'OFFICE', label: 'Văn phòng', icon: MapPin },
                { key: 'REMOTE', label: 'Remote', icon: Laptop },
                { key: 'ONSITE_CLIENT', label: 'Công tác', icon: Send },
              ].map((mode) => {
                const Icon = mode.icon;
                const active = checkinForm.workMode === mode.key;
                return (
                  <button
                    key={mode.key}
                    type="button"
                    onClick={() =>
                      setCheckinForm({ ...checkinForm, workMode: mode.key as any })
                    }
                    className={`py-2 px-2 rounded-xl border text-[11px] font-semibold flex flex-col items-center gap-1 transition ${
                      active
                        ? 'bg-emerald-50 border-emerald-500 text-emerald-800'
                        : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {mode.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <label className="font-semibold text-slate-600 block mb-1">Giờ vào</label>
                <input
                  type="time"
                  value={checkinForm.checkInTime}
                  onChange={(e) => setCheckinForm({ ...checkinForm, checkInTime: e.target.value })}
                  className="w-full px-2 py-1.5 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-600 block mb-1">Giờ ra</label>
                <input
                  type="time"
                  value={checkinForm.checkOutTime}
                  onChange={(e) => setCheckinForm({ ...checkinForm, checkOutTime: e.target.value })}
                  className="w-full px-2 py-1.5 rounded-lg border border-slate-300"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-600 block mb-1">Tổng giờ</label>
                <input
                  type="number"
                  step="0.5"
                  value={checkinForm.hoursWorked}
                  onChange={(e) =>
                    setCheckinForm({ ...checkinForm, hoursWorked: Number(e.target.value) })
                  }
                  className="w-full px-2 py-1.5 rounded-lg border border-slate-300"
                />
              </div>
            </div>

            <div>
              <label className="font-semibold text-slate-600 block mb-1">Dự án / Đề tài</label>
              <select
                value={checkinForm.projectId}
                onChange={(e) => setCheckinForm({ ...checkinForm, projectId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-semibold text-slate-600 block mb-1">
                Kết quả công việc hôm nay *
              </label>
              <textarea
                required
                rows={3}
                value={checkinForm.summary}
                onChange={(e) => setCheckinForm({ ...checkinForm, summary: e.target.value })}
                placeholder="Ghi ngắn gọn các đầu việc đã hoàn thành..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
            </div>

            <label className="flex items-center gap-2 font-medium text-slate-700">
              <input
                type="checkbox"
                checked={checkinForm.isBillableStipend}
                onChange={(e) =>
                  setCheckinForm({ ...checkinForm, isBillableStipend: e.target.checked })
                }
              />
              Có tính bồi dưỡng dự án có phí (150.000đ/ngày)
            </label>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition"
            >
              Xác nhận Chấm công & Lưu Nhật ký
            </button>
          </form>

          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-sm">
            <h2 className="text-sm font-bold text-[#13294B]">
              Lịch sử Chấm công & Nhật ký công việc gần đây
            </h2>
            <div className="divide-y divide-slate-100">
              {logs.map((l) => (
                <div key={l.id} className="py-3.5 space-y-1.5">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">{l.memberName}</span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          l.workMode === 'REMOTE'
                            ? 'bg-sky-100 text-sky-800'
                            : l.workMode === 'ONSITE_CLIENT'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {l.workMode === 'OFFICE'
                          ? 'Văn phòng'
                          : l.workMode === 'REMOTE'
                            ? 'Remote'
                            : 'Công tác'}
                      </span>
                      <span className="text-xs text-slate-500">
                        {l.workDate} • {l.checkInTime}–{l.checkOutTime || '--'} ({l.hoursWorked}h)
                      </span>
                    </div>
                    <button
                      onClick={() => handleApproveLog(l.id, l.approvedByLead)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                        l.approvedByLead
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-emerald-50 hover:text-emerald-700'
                      }`}
                    >
                      {l.approvedByLead ? '✓ Đã duyệt công' : 'Duyệt công'}
                    </button>
                  </div>
                  <div className="text-xs font-medium text-emerald-700">{l.projectName}</div>
                  <p className="text-xs text-slate-600">{l.summary}</p>
                  {l.isBillableStipend && (
                    <div className="text-[11px] text-amber-700 font-semibold">
                      Bồi dưỡng dự án: {fmtVnd(l.stipendAmount)} (chuyển qua Trưởng nhóm)
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'leaves' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleLeaveSubmit}
            className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 text-xs h-fit shadow-sm"
          >
            <h2 className="text-sm font-bold text-[#13294B] flex items-center gap-2">
              <CalendarPlus className="w-4 h-4 text-emerald-600" />
              Gửi Đơn phép / Remote / Công tác
            </h2>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Người gửi</label>
              <select
                value={leaveForm.memberId}
                onChange={(e) => setLeaveForm({ ...leaveForm, memberId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Loại đơn</label>
              <select
                value={leaveForm.requestType}
                onChange={(e) => setLeaveForm({ ...leaveForm, requestType: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              >
                {Object.entries(LEAVE_TYPE_LABEL).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="font-semibold text-slate-600 block mb-1">Từ ngày</label>
                <input
                  type="date"
                  value={leaveForm.startDate}
                  onChange={(e) => setLeaveForm({ ...leaveForm, startDate: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="font-semibold text-slate-600 block mb-1">Đến ngày</label>
                <input
                  type="date"
                  value={leaveForm.endDate}
                  onChange={(e) => setLeaveForm({ ...leaveForm, endDate: e.target.value })}
                  className="w-full px-2.5 py-2 rounded-xl border border-slate-300"
                />
              </div>
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Lý do *</label>
              <textarea
                required
                rows={3}
                value={leaveForm.reason}
                onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })}
                placeholder="VD: Đi bàn giao Website Tây Ninh hoặc làm Remote sau 2 tháng thực tập..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#13294B] hover:bg-[#1B365D] text-white font-semibold"
            >
              Gửi Ban Giám đốc / Quản lý duyệt
            </button>
          </form>

          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-200 p-5 space-y-3 shadow-sm">
            <h2 className="text-sm font-bold text-[#13294B]">Danh sách Đơn từ & Phê duyệt</h2>
            <div className="divide-y divide-slate-100">
              {leaves.map((lv) => (
                <div
                  key={lv.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-bold text-sm text-slate-900">{lv.memberName}</span>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {LEAVE_TYPE_LABEL[lv.requestType] || lv.requestType}
                      </span>
                      <span className="text-xs text-slate-500">
                        {lv.startDate} → {lv.endDate}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{lv.reason}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {lv.status === 'PENDING' ? (
                      <>
                        <button
                          onClick={() => handleLeaveDecision(lv.id, 'APPROVED')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" /> Duyệt
                        </button>
                        <button
                          onClick={() => handleLeaveDecision(lv.id, 'REJECTED')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold"
                        >
                          <XCircle className="w-3.5 h-3.5" /> Từ chối
                        </button>
                      </>
                    ) : (
                      <span
                        className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                          lv.status === 'APPROVED'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-rose-50 text-rose-700'
                        }`}
                      >
                        {lv.status === 'APPROVED' ? 'Đã duyệt' : 'Từ chối'}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
