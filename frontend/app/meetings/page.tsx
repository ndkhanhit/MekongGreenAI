'use client';

import React, { useEffect, useState } from 'react';
import {
  FileText,
  Plus,
  Download,
  Printer,
  CheckCircle2,
  Trash2,
  Save,
  Eye,
  Edit3,
  ListChecks,
} from 'lucide-react';
import { v3Api } from '../../services/v3.service';

interface SectionItem {
  label: string;
  content: string;
}
interface Section {
  title: string;
  items: SectionItem[];
}
interface ActionItem {
  stt: number;
  taskTitle: string;
  assignees: string;
  deadline: string;
  expectedResult: string;
  projectId?: string;
  syncedTaskId?: string;
}
interface MeetingRecord {
  id?: string;
  code: string;
  title: string;
  meetingDate: string;
  startTime: string;
  endTime: string;
  location: string;
  chairperson: string;
  directorRep: string;
  scientificAdvisor: string;
  secretary: string;
  attendees: string[];
  absentees: string[];
  sections: Section[];
  actionItems: ActionItem[];
  status: 'DRAFT' | 'FINALIZED';
  tasksSynced?: boolean;
}

function formatVnDate(iso: string) {
  const parts = (iso || '').split('-');
  if (parts.length !== 3) return iso;
  return `ngày ${Number(parts[2])} tháng ${Number(parts[1])} năm ${parts[0]}`;
}

function formatShortDate(iso?: string) {
  if (!iso) return 'Theo kế hoạch';
  const parts = iso.split('-');
  if (parts.length !== 3) return iso;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

const EMPTY_MEETING = (): MeetingRecord => {
  const today = new Date().toISOString().slice(0, 10);
  return {
    code: '',
    title: 'V/v họp giao ban tuần, rà soát tiến độ dự án và phân công nhóm thực tập',
    meetingDate: today,
    startTime: '08:30',
    endTime: '10:30',
    location:
      'Văn phòng Công ty TNHH Công nghệ Mekong Green AI (183 Hà Huy Tập, Long Xuyên, An Giang).',
    chairperson: 'Đoàn Quân Bảo, Chủ tịch hội đồng quản trị',
    directorRep: 'Bích (Giám đốc điều hành)',
    scientificAdvisor: 'Đoàn Thanh Nghị',
    secretary: 'Nguyễn Duy Khánh',
    attendees: ['Tâm', 'Khánh', 'Bằng', 'Trung'],
    absentees: [],
    sections: [
      {
        title: '1. Rà soát tiến độ các dự án & đề tài',
        items: [{ label: 'Phương án chốt', content: '' }],
      },
    ],
    actionItems: [
      {
        stt: 1,
        taskTitle: '',
        assignees: '',
        deadline: today,
        expectedResult: '',
      },
    ],
    status: 'DRAFT',
  };
};

export default function MeetingsPage() {
  const [meetings, setMeetings] = useState<MeetingRecord[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [selected, setSelected] = useState<MeetingRecord | null>(null);
  const [tab, setTab] = useState<'edit' | 'preview'>('edit');
  const [attendeesText, setAttendeesText] = useState('');
  const [absenteesText, setAbsenteesText] = useState('');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const loadAll = async (keepId?: string) => {
    const [mList, pList] = await Promise.all([v3Api.listMeetings(), v3Api.listProjects()]);
    setMeetings(mList);
    setProjects(pList);
    const target = keepId ? mList.find((x) => x.id === keepId) : mList[0];
    if (target) {
      selectMeeting(target);
    }
  };

  useEffect(() => {
    loadAll();
    const onRefresh = () => loadAll();
    window.addEventListener('mgai:data-updated', onRefresh);
    return () => window.removeEventListener('mgai:data-updated', onRefresh);
  }, []);

  const selectMeeting = (m: MeetingRecord) => {
    setSelected(JSON.parse(JSON.stringify(m)));
    setAttendeesText((m.attendees || []).join(', '));
    setAbsenteesText((m.absentees || []).join('; '));
  };

  const handleCreateNew = () => {
    const fresh = EMPTY_MEETING();
    selectMeeting(fresh);
    setTab('edit');
    setNotice(null);
  };

  const handleSave = async () => {
    if (!selected) return;
    setSaving(true);
    setNotice(null);
    try {
      const payload: MeetingRecord = {
        ...selected,
        attendees: attendeesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        absentees: absenteesText
          .split(';')
          .map((s) => s.trim())
          .filter(Boolean),
      };
      const saved = selected.id
        ? await v3Api.updateMeeting(selected.id, payload)
        : await v3Api.createMeeting(payload);
      await loadAll(saved.id);
      setNotice('Đã lưu biên bản họp thành công! Bạn có thể tải file Word (.DOCX) hoặc in PDF ngay.');
    } catch (e: any) {
      setNotice(`Lỗi: ${e.message}`);
    } finally {
      setSaving(false);
    }
  };

  const handleSyncTasks = async () => {
    if (!selected?.id) {
      setNotice('Vui lòng bấm "Lưu biên bản" trước khi đồng bộ giao việc.');
      return;
    }
    const res = await v3Api.syncMeetingTasks(selected.id);
    await loadAll(selected.id);
    setNotice(
      `Đã chốt biên bản và đồng bộ ${res.createdCount} đầu việc mới sang bảng Dự án / Kanban!`,
    );
  };

  const handleDeleteMeeting = async () => {
    if (!selected?.id) return;
    if (!confirm(`Xác nhận xóa biên bản ${selected.code}?`)) return;
    await v3Api.deleteMeeting(selected.id);
    setNotice(`Đã xóa biên bản ${selected.code}.`);
    await loadAll();
  };

  const updateSection = (idx: number, patch: Partial<Section>) => {
    if (!selected) return;
    const next = [...selected.sections];
    next[idx] = { ...next[idx], ...patch };
    setSelected({ ...selected, sections: next });
  };

  const updateSectionItem = (sIdx: number, iIdx: number, patch: Partial<SectionItem>) => {
    if (!selected) return;
    const next = [...selected.sections];
    const items = [...next[sIdx].items];
    items[iIdx] = { ...items[iIdx], ...patch };
    next[sIdx] = { ...next[sIdx], items };
    setSelected({ ...selected, sections: next });
  };

  const updateActionItem = (idx: number, patch: Partial<ActionItem>) => {
    if (!selected) return;
    const next = [...selected.actionItems];
    next[idx] = { ...next[idx], ...patch };
    setSelected({ ...selected, actionItems: next });
  };

  const parsedAttendees = attendeesText
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const parsedAbsentees = absenteesText
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-5 print:p-0 print:max-w-none">
      {/* Top Controls (hidden when printing) */}
      <div className="print:hidden flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-600" />
            Quản lý & Xuất Biên bản họp (Mẫu chuẩn BB-MGAI)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Chỉ cần điền nội dung → tự động xuất file Word (.DOCX) / PDF A4 đúng chuẩn Mekong Green AI và chuyển Bảng III thành công việc.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={handleCreateNew}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" /> Tạo biên bản mới
          </button>
          <button
            onClick={handleSave}
            disabled={saving || !selected}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold disabled:opacity-50"
          >
            <Save className="w-4 h-4" /> {saving ? 'Đang lưu...' : 'Lưu biên bản'}
          </button>
          {selected?.id && (
            <>
              <a
                href={v3Api.getMeetingDocxUrl(selected.id)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
              >
                <Download className="w-4 h-4" /> Xuất Word (.DOCX)
              </a>
              <button
                onClick={() => {
                  setTab('preview');
                  setTimeout(() => window.print(), 200);
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs font-semibold"
              >
                <Printer className="w-4 h-4" /> In / Xuất PDF
              </button>
              <button
                onClick={handleSyncTasks}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-semibold"
              >
                <ListChecks className="w-4 h-4" /> Chốt & Tự giao việc
              </button>
              <button
                onClick={handleDeleteMeeting}
                className="inline-flex items-center gap-1 px-2.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-semibold"
                title="Xóa biên bản này"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </>
          )}
        </div>
      </div>

      {notice && (
        <div className="print:hidden p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* List selector + mode switcher */}
      <div className="print:hidden flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200">
        <div className="flex items-center gap-2 overflow-x-auto">
          {meetings.map((m) => (
            <button
              key={m.id}
              onClick={() => selectMeeting(m)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap border transition ${
                selected?.id === m.id
                  ? 'bg-indigo-600 text-white border-indigo-600'
                  : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
              }`}
            >
              {m.code} ({m.meetingDate})
            </button>
          ))}
        </div>

        <div className="inline-flex rounded-xl bg-slate-100 p-1">
          <button
            onClick={() => setTab('edit')}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold ${
              tab === 'edit' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <Edit3 className="w-3.5 h-3.5" /> Form điền nội dung
          </button>
          <button
            onClick={() => setTab('preview')}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold ${
              tab === 'preview' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            <Eye className="w-3.5 h-3.5" /> Xem trước bản in A4
          </button>
        </div>
      </div>

      {/* FORM EDITOR */}
      {selected && tab === 'edit' && (
        <div className="print:hidden space-y-5">
          {/* Header Meta */}
          <div className="tech-card rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
              Thông tin chung Biên bản họp
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Số biên bản (tự sinh nếu trống)
                </label>
                <input
                  value={selected.code}
                  onChange={(e) => setSelected({ ...selected, code: e.target.value })}
                  placeholder="VD: 13/2026/BB-MGAI"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Ngày họp
                </label>
                <input
                  type="date"
                  value={selected.meetingDate}
                  onChange={(e) => setSelected({ ...selected, meetingDate: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Giờ bắt đầu
                </label>
                <input
                  type="time"
                  value={selected.startTime}
                  onChange={(e) => setSelected({ ...selected, startTime: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Giờ kết thúc
                </label>
                <input
                  type="time"
                  value={selected.endTime}
                  onChange={(e) => setSelected({ ...selected, endTime: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Tiêu đề cuộc họp (V/v ...)
                </label>
                <input
                  value={selected.title}
                  onChange={(e) => setSelected({ ...selected, title: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Địa điểm
                </label>
                <input
                  value={selected.location}
                  onChange={(e) => setSelected({ ...selected, location: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
                />
              </div>
            </div>
          </div>

          {/* Section I */}
          <div className="tech-card rounded-2xl p-5 space-y-4">
            <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
              I. Thành phần tham dự
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Chủ trì
                </label>
                <input
                  value={selected.chairperson}
                  onChange={(e) => setSelected({ ...selected, chairperson: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Đại diện Ban Giám đốc
                </label>
                <input
                  value={selected.directorRep}
                  onChange={(e) => setSelected({ ...selected, directorRep: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Cố vấn khoa học
                </label>
                <input
                  value={selected.scientificAdvisor}
                  onChange={(e) =>
                    setSelected({ ...selected, scientificAdvisor: e.target.value })
                  }
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Thư ký cuộc họp (bổ sung chuẩn hành chính)
                </label>
                <input
                  value={selected.secretary}
                  onChange={(e) => setSelected({ ...selected, secretary: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Thành viên tham dự (cách nhau dấu phẩy)
                </label>
                <input
                  value={attendeesText}
                  onChange={(e) => setAttendeesText(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                  Vắng mặt có lý do (cách nhau dấu chấm phẩy)
                </label>
                <input
                  value={absenteesText}
                  onChange={(e) => setAbsenteesText(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300"
                />
              </div>
            </div>
          </div>

          {/* Section II */}
          <div className="tech-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                II. Nội dung cuộc họp và các phương án thống nhất
              </h2>
              <button
                onClick={() =>
                  setSelected({
                    ...selected,
                    sections: [
                      ...selected.sections,
                      {
                        title: `${selected.sections.length + 1}. Nội dung mới`,
                        items: [{ label: 'Phương án chốt', content: '' }],
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-indigo-50 text-indigo-700 text-xs font-semibold border border-indigo-200"
              >
                <Plus className="w-3.5 h-3.5" /> Thêm mục lớn
              </button>
            </div>

            <div className="space-y-4">
              {selected.sections.map((sec, sIdx) => (
                <div
                  key={sIdx}
                  className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3"
                >
                  <div className="flex items-center gap-2">
                    <input
                      value={sec.title}
                      onChange={(e) => updateSection(sIdx, { title: e.target.value })}
                      className="flex-1 px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-300 bg-white"
                    />
                    <button
                      onClick={() =>
                        setSelected({
                          ...selected,
                          sections: selected.sections.filter((_, i) => i !== sIdx),
                        })
                      }
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {sec.items.map((item, iIdx) => (
                    <div key={iIdx} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-start">
                      <input
                        value={item.label}
                        onChange={(e) =>
                          updateSectionItem(sIdx, iIdx, { label: e.target.value })
                        }
                        placeholder="Nhãn (VD: Phương án chốt)"
                        className="md:col-span-3 px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white"
                      />
                      <textarea
                        rows={2}
                        value={item.content}
                        onChange={(e) =>
                          updateSectionItem(sIdx, iIdx, { content: e.target.value })
                        }
                        placeholder="Nội dung chi tiết..."
                        className="md:col-span-8 px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                      />
                      <button
                        onClick={() => {
                          const nextItems = sec.items.filter((_, k) => k !== iIdx);
                          updateSection(sIdx, { items: nextItems });
                        }}
                        className="md:col-span-1 p-1.5 text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}

                  <button
                    onClick={() =>
                      updateSection(sIdx, {
                        items: [...sec.items, { label: '', content: '' }],
                      })
                    }
                    className="text-[11px] font-semibold text-indigo-600 hover:underline"
                  >
                    + Thêm gạch đầu dòng
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Section III */}
          <div className="tech-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900 uppercase tracking-wide">
                  III. Bảng phân công thực hiện (Tự động chuyển thành Task)
                </h2>
                <p className="text-[11px] text-slate-500">
                  Đã bổ sung cột Thời hạn (Deadline) và Dự án liên quan để theo dõi tự động sau họp.
                </p>
              </div>
              <button
                onClick={() =>
                  setSelected({
                    ...selected,
                    actionItems: [
                      ...selected.actionItems,
                      {
                        stt: selected.actionItems.length + 1,
                        taskTitle: '',
                        assignees: '',
                        deadline: selected.meetingDate,
                        expectedResult: '',
                      },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200"
              >
                <Plus className="w-3.5 h-3.5" /> Thêm đầu việc
              </button>
            </div>

            <div className="space-y-3">
              {selected.actionItems.map((act, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 grid grid-cols-1 md:grid-cols-12 gap-2 items-start"
                >
                  <div className="md:col-span-3 space-y-1">
                    <label className="text-[10px] font-bold text-slate-500">
                      #{idx + 1} Nội dung công việc
                    </label>
                    <input
                      value={act.taskTitle}
                      onChange={(e) => updateActionItem(idx, { taskTitle: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                    />
                  </div>
                  <div className="md:col-span-2 space-y-1">
                    <label className="text-[10px] font-bold text-slate-500">Phụ trách</label>
                    <input
                      value={act.assignees}
                      onChange={(e) => updateActionItem(idx, { assignees: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                    />
                  </div>
                  <div className="md:col-span-2 space-y-1">
                    <label className="text-[10px] font-bold text-slate-500">Thời hạn</label>
                    <input
                      type="date"
                      value={act.deadline || ''}
                      onChange={(e) => updateActionItem(idx, { deadline: e.target.value })}
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                    />
                  </div>
                  <div className="md:col-span-2 space-y-1">
                    <label className="text-[10px] font-bold text-slate-500">Dự án liên quan</label>
                    <select
                      value={act.projectId || ''}
                      onChange={(e) => updateActionItem(idx, { projectId: e.target.value })}
                      className="w-full px-2 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                    >
                      <option value="">-- Chung --</option>
                      {projects.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.code}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="md:col-span-2 space-y-1">
                    <label className="text-[10px] font-bold text-slate-500">
                      Phương án / Kết quả
                    </label>
                    <textarea
                      rows={2}
                      value={act.expectedResult}
                      onChange={(e) =>
                        updateActionItem(idx, { expectedResult: e.target.value })
                      }
                      className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 bg-white"
                    />
                  </div>
                  <div className="md:col-span-1 flex justify-end pt-5">
                    <button
                      onClick={() =>
                        setSelected({
                          ...selected,
                          actionItems: selected.actionItems.filter((_, i) => i !== idx),
                        })
                      }
                      className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* A4 PRINT PREVIEW (Matching official Mekong Green AI BB-MGAI template) */}
      {selected && (tab === 'preview' || true) && (
        <div
          className={`${
            tab === 'preview' ? 'block' : 'hidden print:block'
          } bg-white mx-auto max-w-[210mm] p-10 print:p-0 shadow-xl print:shadow-none border border-slate-200 print:border-none text-slate-900`}
          style={{ fontFamily: '"Times New Roman", Times, serif' }}
        >
          {/* Top Header */}
          <div className="grid grid-cols-12 gap-4 items-start text-center">
            <div className="col-span-5 space-y-1">
              <div className="inline-flex flex-col items-center">
                <div className="text-2xl font-black tracking-tight text-emerald-700 leading-none">
                  MG
                </div>
                <div className="text-[10px] font-bold text-blue-700 tracking-wide">
                  Mekong Green AI
                </div>
              </div>
              <div className="text-[13px] font-bold text-emerald-800 uppercase leading-snug">
                CÔNG TY TNHH CÔNG NGHỆ
                <br />
                MEKONG GREEN AI
              </div>
              <div className="w-24 h-[1px] bg-emerald-700 mx-auto my-1" />
              <div className="text-[13px]">Số: {selected.code || '.../BB-MGAI'}</div>
            </div>

            <div className="col-span-7 space-y-1">
              <div className="text-[13px] font-bold uppercase">
                CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
              </div>
              <div className="text-[14px] font-bold">Độc lập - Tự do - Hạnh phúc</div>
              <div className="w-40 h-[1px] bg-slate-800 mx-auto my-1" />
              <div className="text-[13px] italic pt-1">
                Long Xuyên, {formatVnDate(selected.meetingDate)}
              </div>
            </div>
          </div>

          <div className="text-center text-[11px] italic text-slate-600 border-b border-slate-300 pb-2 mt-3">
            Địa chỉ: 183 Hà Huy Tập, Long Xuyên, An Giang • ĐT/Zalo: 0858.300.789 • Website:
            www.megatechaiag.com
          </div>

          {/* Document Title */}
          <div className="text-center mt-5 mb-4">
            <h2 className="text-[19px] font-bold text-[#1B365D] uppercase">BIÊN BẢN HỌP</h2>
            <p className="text-[14px] font-bold mt-1 max-w-2xl mx-auto leading-snug">
              {selected.title}
            </p>
          </div>

          {/* Meta */}
          <div className="text-[14px] space-y-1 mb-4">
            <p>
              <b>
                <i>Thời gian:</i>
              </b>{' '}
              Từ {selected.startTime || '08:30'} đến {selected.endTime || '11:00'},{' '}
              {formatVnDate(selected.meetingDate)}.
            </p>
            <p>
              <b>
                <i>Địa điểm:</i>
              </b>{' '}
              {selected.location}
            </p>
          </div>

          {/* Section I */}
          <div className="mb-4">
            <h3 className="text-[14px] font-bold text-[#1B365D] uppercase mb-2">
              I. THÀNH PHẦN THAM DỰ
            </h3>
            <ul className="list-disc pl-6 space-y-1 text-[13.5px]">
              <li className="text-red-700">
                <b>Chủ trì:</b> {selected.chairperson}
              </li>
              {selected.directorRep && (
                <li className="text-red-700">
                  <b>Đại diện Ban Giám đốc:</b> {selected.directorRep}
                </li>
              )}
              {selected.scientificAdvisor && (
                <li className="text-red-700">
                  <b>Cố vấn khoa học:</b> {selected.scientificAdvisor}
                </li>
              )}
              {selected.secretary && (
                <li>
                  <b>Thư ký cuộc họp:</b> {selected.secretary}
                </li>
              )}
              <li className="text-red-700">
                <b>Thành viên tham dự:</b> {parsedAttendees.join(', ')}.
              </li>
              {parsedAbsentees.length > 0 && (
                <li className="text-red-700">
                  <b>Vắng mặt (có lý do):</b> {parsedAbsentees.join('; ')}.
                </li>
              )}
            </ul>
          </div>

          {/* Section II */}
          <div className="mb-5">
            <h3 className="text-[14px] font-bold text-[#1B365D] uppercase mb-2">
              II. NỘI DUNG CUỘC HỌP VÀ CÁC PHƯƠNG ÁN THỐNG NHẤT
            </h3>
            <div className="space-y-3 text-[13.5px]">
              {selected.sections.map((sec, idx) => (
                <div key={idx}>
                  <div className="font-bold mb-1">{sec.title}</div>
                  <ul className="list-disc pl-6 space-y-1 text-justify">
                    {sec.items.map((it, k) => (
                      <li key={k}>
                        {it.label ? <b>{it.label}: </b> : null}
                        {it.content}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* Section III */}
          <div className="mb-5">
            <h3 className="text-[14px] font-bold text-[#1B365D] uppercase mb-2">
              III. BẢNG PHÂN CÔNG THỰC HIỆN
            </h3>
            <table className="w-full border-collapse text-[13px]">
              <thead>
                <tr className="bg-[#1B365D] text-white">
                  <th className="border border-slate-500 px-2 py-2 w-10 text-center">STT</th>
                  <th className="border border-slate-500 px-2 py-2 text-left">
                    Nội dung công việc
                  </th>
                  <th className="border border-slate-500 px-2 py-2 w-36 text-left">Phụ trách</th>
                  <th className="border border-slate-500 px-2 py-2 w-24 text-center">Thời hạn</th>
                  <th className="border border-slate-500 px-2 py-2 text-left">
                    Phương án / Kết quả yêu cầu
                  </th>
                </tr>
              </thead>
              <tbody>
                {selected.actionItems.map((act, idx) => (
                  <tr key={idx}>
                    <td className="border border-slate-400 px-2 py-2 text-center font-bold">
                      {idx + 1}
                    </td>
                    <td className="border border-slate-400 px-2 py-2">{act.taskTitle}</td>
                    <td className="border border-slate-400 px-2 py-2">{act.assignees}</td>
                    <td className="border border-slate-400 px-2 py-2 text-center whitespace-nowrap">
                      {formatShortDate(act.deadline)}
                    </td>
                    <td className="border border-slate-400 px-2 py-2 text-justify">
                      {act.expectedResult}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="italic text-[13.5px] mb-6">
            Biên bản được lập xong và thông qua để làm căn cứ triển khai thực hiện./.
          </p>

          {/* Signatures */}
          <div className="grid grid-cols-2 text-center text-[13.5px] mb-10">
            <div>
              <div className="font-bold uppercase">THƯ KÝ CUỘC HỌP</div>
              <div className="italic text-[12px]">(Ký, ghi rõ họ tên)</div>
              <div className="h-20" />
              <div className="font-bold">{selected.secretary}</div>
            </div>
            <div>
              <div className="font-bold uppercase">CHỦ TỌA / ĐẠI DIỆN CÔNG TY</div>
              <div className="italic text-[12px]">(Ký, ghi rõ họ tên và đóng dấu)</div>
              <div className="h-20" />
              <div className="font-bold">{selected.chairperson.split(',')[0]}</div>
            </div>
          </div>

          <div className="text-[12px]">
            <div className="font-bold italic">Nơi nhận:</div>
            <div>- Ban Giám đốc Công ty;</div>
            <div>- Các bộ phận liên quan;</div>
            <div>- Lưu: VT, Hồ sơ cuộc họp.</div>
          </div>
        </div>
      )}
    </div>
  );
}
