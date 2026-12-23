'use client';

import React, { useEffect, useState } from 'react';
import {
  GraduationCap,
  Plus,
  Laptop,
  CheckCircle2,
  Sparkles,
  Clock,
  ShieldCheck,
  X,
} from 'lucide-react';
import { v3Api } from '../../services/v3.service';

const fmtVnd = (n: number) => `${new Intl.NumberFormat('vi-VN').format(Math.round(n || 0))}đ`;

const STATUS_BADGE: Record<string, string> = {
  INTERVIEWING: 'bg-amber-100 text-amber-800',
  ACCEPTED: 'bg-blue-100 text-blue-800',
  INTERNING: 'bg-emerald-100 text-emerald-800',
  REMOTE_EXTENDED: 'bg-violet-100 text-violet-800',
  COMPLETED: 'bg-slate-200 text-slate-700',
};

const STATUS_LABEL: Record<string, string> = {
  INTERVIEWING: 'Đang phỏng vấn',
  ACCEPTED: 'Đạt tuyển chọn',
  INTERNING: 'Đang thực tập (2 tháng)',
  REMOTE_EXTENDED: 'Làm Remote sau 2 tháng',
  COMPLETED: 'Đã hoàn thành',
};

export default function AcademicAndAiPage() {
  const [tab, setTab] = useState<'students' | 'logs' | 'ai'>('students');
  const [members, setMembers] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [newStudent, setNewStudent] = useState({
    fullName: '',
    email: '',
    memberType: 'INTERN' as 'INTERN' | 'THESIS_STUDENT',
    workMode: 'ONSITE' as 'ONSITE' | 'REMOTE' | 'HYBRID',
    mentorId: 'mem-khanh',
    studentCode: '',
    university: 'Đại học An Giang (AGU)',
    faculty: 'Công nghệ Thông tin',
    teamGroup: 'Nhóm Đề án AI',
    internshipStartDate: new Date().toISOString().slice(0, 10),
    internshipEndDate: '2027-02-23',
    voluntaryCommitment: true,
    stipendProjectEligible: true,
  });

  const [newLog, setNewLog] = useState({
    memberId: 'mem-sv-01',
    workMode: 'REMOTE',
    projectId: 'proj-smart-rice',
    checkInTime: '08:00',
    checkOutTime: '17:00',
    hoursWorked: 8,
    summary: '',
    blockers: '',
    isBillableStipend: true,
    stipendAmount: 150000,
  });

  const [newSeatName, setNewSeatName] = useState('');

  const loadAll = async () => {
    const [mList, pList, lList, sList] = await Promise.all([
      v3Api.listMembers(),
      v3Api.listProjects(),
      v3Api.listDailyLogs(),
      v3Api.listSubscriptions(),
    ]);
    setMembers(mList);
    setProjects(pList);
    setLogs(lList);
    setSubscriptions(sList);
  };

  useEffect(() => {
    loadAll();
    const onRefresh = () => loadAll();
    window.addEventListener('mgai:data-updated', onRefresh);
    return () => window.removeEventListener('mgai:data-updated', onRefresh);
  }, []);

  const mentors = members.filter(
    (m) => m.memberType === 'FULL_TIME' || m.memberType === 'PART_TIME',
  );
  const students = members.filter(
    (m) => m.memberType === 'INTERN' || m.memberType === 'THESIS_STUDENT',
  );

  const handleAddStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      await v3Api.createMember({
        fullName: newStudent.fullName,
        email: newStudent.email || undefined,
        memberType: newStudent.memberType,
        workMode: newStudent.workMode,
        mentorId: newStudent.mentorId || undefined,
        department: newStudent.teamGroup,
        jobTitle:
          newStudent.memberType === 'INTERN'
            ? 'Thực tập sinh'
            : 'Sinh viên Khóa luận (Tự nguyện)',
        academicProfile: {
          university: newStudent.university,
          faculty: newStudent.faculty,
          studentCode: newStudent.studentCode,
          cohort: 'Đợt mới 2026-2027',
          teamGroup: newStudent.teamGroup,
          internshipStartDate: newStudent.internshipStartDate,
          internshipEndDate: newStudent.internshipEndDate,
          voluntaryCommitment: newStudent.voluntaryCommitment,
          interviewStatus: 'INTERNING',
          stipendProjectEligible: newStudent.stipendProjectEligible,
        },
      });
      setShowAddStudent(false);
      setNewStudent({ ...newStudent, fullName: '', email: '', studentCode: '' });
      loadAll();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const toggleRemoteMode = async (student: any) => {
    const nextMode = student.workMode === 'REMOTE' ? 'ONSITE' : 'REMOTE';
    await v3Api.updateMember(student.id, {
      workMode: nextMode,
      academicProfile: {
        ...(student.academicProfile || {}),
        interviewStatus: nextMode === 'REMOTE' ? 'REMOTE_EXTENDED' : 'INTERNING',
      },
    });
    loadAll();
  };

  const handleCreateLog = async (e: React.FormEvent) => {
    e.preventDefault();
    await v3Api.createDailyLog(newLog);
    setNewLog({ ...newLog, summary: '', blockers: '' });
    loadAll();
  };

  const handleApproveLog = async (id: string, current: boolean) => {
    await v3Api.approveDailyLog(id, !current);
    loadAll();
  };

  const handleAddAiSeat = async (sub: any) => {
    if (!newSeatName.trim()) return;
    if (sub.assignedMemberNames.length >= sub.totalSeats) {
      alert(`Gói đã đạt tối đa ${sub.totalSeats} nhân sự!`);
      return;
    }
    await v3Api.updateSubscription(sub.id, {
      assignedMemberNames: [...sub.assignedMemberNames, newSeatName.trim()],
    });
    setNewSeatName('');
    loadAll();
  };

  const handleRemoveAiSeat = async (sub: any, name: string) => {
    await v3Api.updateSubscription(sub.id, {
      assignedMemberNames: sub.assignedMemberNames.filter((n: string) => n !== name),
    });
    loadAll();
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <GraduationCap className="w-5 h-5 text-emerald-600" />
            Thực tập sinh, Khóa luận, Chấm công Remote & Tài khoản AI
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Quản lý sinh viên AGU theo nhóm đề án, giới hạn Mentor, chấm công bồi dưỡng dự án có phí, làm Remote sau 2 tháng và gói AI công ty.
          </p>
        </div>

        <button
          onClick={() => setShowAddStudent(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
        >
          <Plus className="w-4 h-4" /> Thêm Thực tập sinh / SV Khóa luận
        </button>
      </div>

      {/* Tabs */}
      <div className="inline-flex rounded-2xl bg-white border border-slate-200 p-1 gap-1">
        <button
          onClick={() => setTab('students')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
            tab === 'students' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          1. Thực tập sinh & Khóa luận ({students.length})
        </button>
        <button
          onClick={() => setTab('logs')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
            tab === 'logs' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          2. Chấm công Remote & Nhật ký Bồi dưỡng ({logs.length})
        </button>
        <button
          onClick={() => setTab('ai')}
          className={`px-4 py-2 rounded-xl text-xs font-semibold transition ${
            tab === 'ai' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:bg-slate-100'
          }`}
        >
          3. Tài khoản AI Doanh nghiệp ({subscriptions.length})
        </button>
      </div>

      {/* TAB 1: STUDENTS */}
      {tab === 'students' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {students.map((st) => {
            const mentor = mentors.find((m) => m.id === st.mentorId);
            const ap = st.academicProfile || {};
            return (
              <div key={st.id} className="tech-card rounded-2xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                        {st.code}
                      </span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded ${
                          st.memberType === 'INTERN'
                            ? 'bg-emerald-50 text-emerald-700'
                            : 'bg-cyan-50 text-cyan-700'
                        }`}
                      >
                        {st.memberType === 'INTERN' ? 'Thực tập sinh' : 'Khóa luận'}
                      </span>
                    </div>
                    <h3 className="font-bold text-sm text-slate-900 mt-1">{st.fullName}</h3>
                    <div className="text-[11px] text-slate-500">
                      MSSV: <b>{ap.studentCode || '---'}</b> • {ap.university || 'AGU'}
                    </div>
                  </div>
                  <span
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                      STATUS_BADGE[ap.interviewStatus] || 'bg-slate-100 text-slate-700'
                    }`}
                  >
                    {STATUS_LABEL[ap.interviewStatus] || st.workMode}
                  </span>
                </div>

                <div className="text-xs space-y-1 text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100">
                  <div>
                    Nhóm đề án: <b className="text-slate-800">{ap.teamGroup || st.department}</b>
                  </div>
                  <div>
                    Mentor hướng dẫn: <b className="text-indigo-700">{mentor?.fullName || 'Chưa gán'}</b>
                  </div>
                  <div>
                    Thời hạn: <b>{ap.internshipStartDate || '---'}</b> →{' '}
                    <b>{ap.internshipEndDate || '---'}</b>
                  </div>
                  <div className="flex items-center gap-2 pt-1 flex-wrap">
                    {ap.voluntaryCommitment && (
                      <span className="inline-flex items-center gap-1 text-[10px] px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold">
                        <ShieldCheck className="w-3 h-3" /> Đã cam kết quy định
                      </span>
                    )}
                    {ap.stipendProjectEligible && (
                      <span className="text-[10px] px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold">
                        Bồi dưỡng dự án có phí
                      </span>
                    )}
                  </div>
                </div>

                {ap.evaluationNote && (
                  <p className="text-[11px] text-slate-500 italic">“{ap.evaluationNote}”</p>
                )}

                <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-xs font-mono font-bold text-slate-700">
                    Chế độ: {st.workMode}
                  </span>
                  <button
                    onClick={() => toggleRemoteMode(st)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-semibold border border-indigo-200 transition"
                  >
                    <Laptop className="w-3.5 h-3.5" />
                    {st.workMode === 'REMOTE' ? 'Chuyển về Văn phòng' : 'Bố trí làm Remote'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 2: DAILY LOGS / REMOTE CHECK-IN & STIPEND */}
      {tab === 'logs' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <form
            onSubmit={handleCreateLog}
            className="tech-card rounded-2xl p-5 space-y-3 text-xs h-fit"
          >
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Clock className="w-4 h-4 text-indigo-600" />
              Ghi nhận Chấm công Remote & Nhật ký ngày
            </h2>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Thành viên / Sinh viên</label>
              <select
                value={newLog.memberId}
                onChange={(e) => setNewLog({ ...newLog, memberId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              >
                {members.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.fullName} ({m.code})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="font-semibold text-slate-600 block mb-1">Hình thức</label>
                <select
                  value={newLog.workMode}
                  onChange={(e) => setNewLog({ ...newLog, workMode: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                >
                  <option value="OFFICE">Văn phòng</option>
                  <option value="REMOTE">Remote (Online tại nhà)</option>
                  <option value="ONSITE_CLIENT">Công tác / Bàn giao</option>
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-600 block mb-1">Số giờ làm</label>
                <input
                  type="number"
                  step="0.5"
                  value={newLog.hoursWorked}
                  onChange={(e) => setNewLog({ ...newLog, hoursWorked: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">Dự án / Đề tài tham gia</label>
              <select
                value={newLog.projectId}
                onChange={(e) => setNewLog({ ...newLog, projectId: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} - {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="font-semibold text-slate-600 block mb-1">
                Công việc đã làm trong ngày *
              </label>
              <textarea
                required
                rows={3}
                value={newLog.summary}
                onChange={(e) => setNewLog({ ...newLog, summary: e.target.value })}
                placeholder="Ghi ngắn gọn kết quả làm được để lưu vào Nhật ký thực tập..."
                className="w-full px-3 py-2 rounded-xl border border-slate-300"
              />
            </div>
            <div className="flex items-center justify-between gap-2 pt-1">
              <label className="flex items-center gap-2 font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={newLog.isBillableStipend}
                  onChange={(e) => setNewLog({ ...newLog, isBillableStipend: e.target.checked })}
                />
                Tính bồi dưỡng dự án có phí
              </label>
              {newLog.isBillableStipend && (
                <input
                  type="number"
                  value={newLog.stipendAmount}
                  onChange={(e) =>
                    setNewLog({ ...newLog, stipendAmount: Number(e.target.value) })
                  }
                  className="w-28 px-2 py-1 rounded-lg border border-slate-300 text-right font-mono"
                />
              )}
            </div>
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold"
            >
              Gửi Chấm công & Nhật ký
            </button>
          </form>

          <div className="lg:col-span-2 tech-card rounded-2xl p-5 space-y-3">
            <h2 className="text-sm font-bold text-slate-900">
              Nhật ký Thực tập, Chấm công Remote & Duyệt Bồi dưỡng (Chuyển qua Trưởng nhóm)
            </h2>
            <div className="space-y-3">
              {logs.map((l) => (
                <div
                  key={l.id}
                  className="p-4 rounded-xl border border-slate-200 bg-white space-y-2"
                >
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">{l.memberName}</span>
                      <span
                        className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                          l.workMode === 'REMOTE'
                            ? 'bg-violet-100 text-violet-800'
                            : 'bg-emerald-100 text-emerald-800'
                        }`}
                      >
                        {l.workMode}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500">
                        {l.workDate} • {l.hoursWorked}h
                      </span>
                    </div>
                    <button
                      onClick={() => handleApproveLog(l.id, l.approvedByLead)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition ${
                        l.approvedByLead
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border-amber-200 hover:bg-amber-100'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {l.approvedByLead ? 'Trưởng nhóm đã duyệt' : 'Duyệt công / bồi dưỡng'}
                    </button>
                  </div>
                  <div className="text-xs text-indigo-700 font-medium">{l.projectName}</div>
                  <p className="text-xs text-slate-700">{l.summary}</p>
                  {l.isBillableStipend && (
                    <div className="text-[11px] font-semibold text-emerald-700">
                      Bồi dưỡng dự án có phí: {fmtVnd(l.stipendAmount)} (chuyển qua Trưởng nhóm)
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: COMPANY AI SUBSCRIPTIONS */}
      {tab === 'ai' && (
        <div className="space-y-4">
          {subscriptions.map((sub) => (
            <div key={sub.id} className="tech-card rounded-2xl p-6 space-y-4">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div>
                  <div className="inline-flex items-center gap-1.5 text-[10px] font-mono px-2 py-0.5 rounded bg-violet-100 text-violet-800 font-bold">
                    <Sparkles className="w-3 h-3" /> ĐỨNG TÊN DOANH NGHIỆP
                  </div>
                  <h3 className="text-base font-bold text-slate-900 mt-1">{sub.name}</h3>
                  <p className="text-xs text-slate-500">
                    Chủ sở hữu: <b>{sub.ownerEntity}</b> • Gia hạn: {sub.renewalDate}
                  </p>
                </div>
                <div className="text-right">
                  <div className="text-xl font-bold text-indigo-700">
                    {fmtVnd(sub.monthlyCost)}/tháng
                  </div>
                  <div className="text-xs text-slate-600">
                    Đã cấp phát:{' '}
                    <b>
                      {sub.assignedMemberNames.length}/{sub.totalSeats} nhân sự
                    </b>
                  </div>
                </div>
              </div>

              {sub.notes && (
                <p className="text-xs text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100">
                  {sub.notes}
                </p>
              )}

              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-700">
                  Danh sách nhân sự đang được cấp tài khoản AI:
                </div>
                <div className="flex flex-wrap gap-2">
                  {sub.assignedMemberNames.map((name: string) => (
                    <span
                      key={name}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-800 border border-indigo-200 text-xs font-medium"
                    >
                      {name}
                      <button
                        onClick={() => handleRemoveAiSeat(sub, name)}
                        className="text-indigo-400 hover:text-rose-600"
                        title="Thu hồi tài khoản"
                      >
                        ×
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2 border-t border-slate-100 max-w-md">
                <input
                  value={newSeatName}
                  onChange={(e) => setNewSeatName(e.target.value)}
                  placeholder="Nhập tên nhân sự cần cấp thêm slot AI..."
                  className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-300"
                />
                <button
                  onClick={() => handleAddAiSeat(sub)}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
                >
                  Cấp slot
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modal: Add Student */}
      {showAddStudent && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddStudent}
            className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-slate-900">
                Thêm Thực tập sinh / Sinh viên Khóa luận
              </h3>
              <button type="button" onClick={() => setShowAddStudent(false)}>
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>

            {errorMsg && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {errorMsg}
              </div>
            )}

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-600 block mb-1">Họ và tên *</label>
                  <input
                    required
                    value={newStudent.fullName}
                    onChange={(e) => setNewStudent({ ...newStudent, fullName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-600 block mb-1">MSSV</label>
                  <input
                    value={newStudent.studentCode}
                    onChange={(e) => setNewStudent({ ...newStudent, studentCode: e.target.value })}
                    placeholder="VD: DTH225199"
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-600 block mb-1">Đối tượng</label>
                  <select
                    value={newStudent.memberType}
                    onChange={(e) =>
                      setNewStudent({ ...newStudent, memberType: e.target.value as any })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  >
                    <option value="INTERN">Thực tập sinh (2 tháng)</option>
                    <option value="THESIS_STUDENT">Sinh viên Khóa luận (Tự nguyện)</option>
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-600 block mb-1">
                    Mentor hướng dẫn (Kiểm tra quota)
                  </label>
                  <select
                    value={newStudent.mentorId}
                    onChange={(e) => setNewStudent({ ...newStudent, mentorId: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  >
                    {mentors.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.fullName} (Tối đa {m.maxMenteeQuota || 5} SV)
                      </option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-600 block mb-1">Ngày bắt đầu</label>
                  <input
                    type="date"
                    value={newStudent.internshipStartDate}
                    onChange={(e) =>
                      setNewStudent({ ...newStudent, internshipStartDate: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-600 block mb-1">Ngày kết thúc</label>
                  <input
                    type="date"
                    value={newStudent.internshipEndDate}
                    onChange={(e) =>
                      setNewStudent({ ...newStudent, internshipEndDate: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
              </div>
              <label className="flex items-center gap-2 font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={newStudent.voluntaryCommitment}
                  onChange={(e) =>
                    setNewStudent({ ...newStudent, voluntaryCommitment: e.target.checked })
                  }
                />
                Đã đồng ý quy định chung & cam kết tự nguyện
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddStudent(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-emerald-600 text-white hover:bg-emerald-500"
              >
                Lưu hồ sơ sinh viên
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
