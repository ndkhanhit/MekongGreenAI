'use client';

import React, { useEffect, useState } from 'react';
import {
  FolderKanban,
  Plus,
  CheckCircle2,
  Clock,
  ArrowRight,
  Sparkles,
  FileText,
  X,
} from 'lucide-react';
import { v3Api } from '../../services/v3.service';

const CATEGORY_OPTIONS = [
  { value: 'ALL', label: 'Tất cả phân loại' },
  { value: 'CLIENT_PROJECT', label: 'Dự án Khách hàng' },
  { value: 'INTERNAL_PROJECT', label: 'Dự án Nội bộ' },
  { value: 'BIDDING', label: 'Đề án Đấu thầu' },
  { value: 'RND_IP', label: 'SHTT / KH&CN' },
  { value: 'INTERNSHIP_TOPIC', label: 'Đề tài Thực tập' },
  { value: 'THESIS_TOPIC', label: 'Đề tài Khóa luận' },
];

const KANBAN_COLS = [
  { key: 'TODO', label: 'Cần thực hiện', color: 'border-slate-300 bg-slate-50/70' },
  { key: 'IN_PROGRESS', label: 'Đang triển khai', color: 'border-amber-300 bg-amber-50/50' },
  { key: 'REVIEW', label: 'Chờ duyệt / Nghiệm thu', color: 'border-cyan-300 bg-cyan-50/50' },
  { key: 'DONE', label: 'Hoàn thành', color: 'border-emerald-300 bg-emerald-50/50' },
];

const fmtVnd = (n?: number) =>
  n ? `${new Intl.NumberFormat('vi-VN').format(Math.round(n))}đ` : '';

export default function ProjectsAndTasksPage() {
  const [projects, setProjects] = useState<any[]>([]);
  const [tasks, setTasks] = useState<any[]>([]);
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [projectFilter, setProjectFilter] = useState('ALL');
  const [showNewProject, setShowNewProject] = useState(false);
  const [showNewTask, setShowNewTask] = useState(false);

  const [newProject, setNewProject] = useState({
    name: '',
    category: 'CLIENT_PROJECT',
    clientName: '',
    leadName: 'Nguyễn Thị Bích',
    budget: '',
    financeNote: '',
    isPaidForInterns: false,
    description: '',
  });

  const [newTask, setNewTask] = useState({
    title: '',
    projectId: '',
    assigneeName: '',
    deadline: new Date().toISOString().slice(0, 10),
    priority: 'HIGH',
    description: '',
  });

  const load = async () => {
    const [pList, tList] = await Promise.all([
      v3Api.listProjects(categoryFilter),
      v3Api.listTasks({ projectId: projectFilter }),
    ]);
    setProjects(pList);
    setTasks(tList);
  };

  useEffect(() => {
    load();
    const onRefresh = () => load();
    window.addEventListener('mgai:data-updated', onRefresh);
    return () => window.removeEventListener('mgai:data-updated', onRefresh);
  }, [categoryFilter, projectFilter]);

  const handleCreateProject = async (e: React.FormEvent) => {
    e.preventDefault();
    await v3Api.createProject({
      ...newProject,
      budget: newProject.budget ? Number(newProject.budget) : undefined,
    });
    setShowNewProject(false);
    setNewProject({
      name: '',
      category: 'CLIENT_PROJECT',
      clientName: '',
      leadName: 'Nguyễn Thị Bích',
      budget: '',
      financeNote: '',
      isPaidForInterns: false,
      description: '',
    });
    load();
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    await v3Api.createTask(newTask);
    setShowNewTask(false);
    setNewTask({
      title: '',
      projectId: '',
      assigneeName: '',
      deadline: new Date().toISOString().slice(0, 10),
      priority: 'HIGH',
      description: '',
    });
    load();
  };

  const moveTask = async (taskId: string, nextStatus: string) => {
    await v3Api.updateTask(taskId, { status: nextStatus });
    load();
  };

  const removeTask = async (taskId: string) => {
    await v3Api.deleteTask(taskId);
    load();
  };

  const handleToggleMilestone = async (
    e: React.MouseEvent,
    projectId: string,
    msId: string,
  ) => {
    e.stopPropagation();
    await v3Api.toggleMilestone(projectId, msId);
    load();
  };

  const nextStatusOf = (cur: string) => {
    const order = ['TODO', 'IN_PROGRESS', 'REVIEW', 'DONE'];
    const idx = order.indexOf(cur);
    return order[(idx + 1) % order.length];
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <FolderKanban className="w-5 h-5 text-indigo-600" />
            Quản lý Dự án, Đề tài & Công việc (Kanban)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Quản lý Dự án khách hàng, Đề án đấu thầu, SHTT/KH&CN, Đề tài Thực tập/Khóa luận và các đầu việc từ Biên bản họp.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setShowNewProject(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" /> Thêm Dự án / Đề tài
          </button>
          <button
            onClick={() => setShowNewTask(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" /> Thêm Đầu việc
          </button>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {CATEGORY_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            onClick={() => setCategoryFilter(opt.value)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition ${
              categoryFilter === opt.value
                ? 'bg-indigo-600 text-white border-indigo-600'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </div>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {projects.map((p) => (
          <div
            key={p.id}
            onClick={() => setProjectFilter(projectFilter === p.id ? 'ALL' : p.id)}
            className={`tech-card rounded-2xl p-5 cursor-pointer transition space-y-3 ${
              projectFilter === p.id ? 'ring-2 ring-indigo-500' : 'hover:border-indigo-300'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                    {p.code}
                  </span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                    {CATEGORY_OPTIONS.find((o) => o.value === p.category)?.label || p.category}
                  </span>
                  {p.isPaidForInterns && (
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Có chấm công bồi dưỡng SV
                    </span>
                  )}
                </div>
                <h3 className="font-bold text-sm text-slate-900 mt-1.5">{p.name}</h3>
              </div>
              <span className="text-sm font-mono font-bold text-indigo-700">{p.progress}%</span>
            </div>

            <p className="text-xs text-slate-600">{p.description}</p>

            <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-indigo-500 to-emerald-500"
                style={{ width: `${p.progress}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-xs text-slate-600 flex-wrap gap-2">
              <span>
                Phụ trách: <b className="text-slate-900">{p.leadName}</b>
              </span>
              {p.budget ? (
                <span>
                  Ngân sách / Gói: <b className="text-emerald-700">{fmtVnd(p.budget)}</b>
                </span>
              ) : null}
            </div>

            {p.financeNote && (
              <div className="text-[11px] text-slate-600 bg-amber-50/70 border border-amber-200/70 rounded-xl p-2.5">
                <b>Phương án tài chính:</b> {p.financeNote}
              </div>
            )}

            {p.milestones?.length > 0 && (
              <div className="pt-2 border-t border-slate-100 space-y-1">
                <div className="text-[10px] font-mono uppercase text-slate-400">
                  Mốc tiến độ (Milestones)
                </div>
                {p.milestones.map((ms: any) => (
                  <button
                    type="button"
                    key={ms.id}
                    onClick={(e) => handleToggleMilestone(e, p.id, ms.id)}
                    className="w-full flex items-center justify-between text-[11px] text-slate-700 hover:bg-slate-50 px-1.5 py-1 rounded-lg transition text-left"
                    title="Bấm để đánh dấu hoàn thành / mở lại mốc tiến độ"
                  >
                    <span className="flex items-center gap-1.5">
                      {ms.status === 'COMPLETED' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      ) : (
                        <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      )}
                      <span className={ms.status === 'COMPLETED' ? 'line-through text-slate-400' : ''}>
                        {ms.title}
                      </span>
                    </span>
                    <span className="font-mono text-slate-500 shrink-0 ml-2">{ms.dueDate}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Kanban Board */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-600" />
            Bảng Kanban Đầu việc ({tasks.length})
            {projectFilter !== 'ALL' && (
              <button
                onClick={() => setProjectFilter('ALL')}
                className="text-xs font-normal text-indigo-600 hover:underline ml-2"
              >
                (Bỏ lọc dự án)
              </button>
            )}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {KANBAN_COLS.map((col) => {
            const colTasks = tasks.filter((t) => t.status === col.key);
            return (
              <div
                key={col.key}
                className={`rounded-2xl border p-3.5 space-y-3 ${col.color}`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800 uppercase tracking-wide">
                    {col.label}
                  </span>
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-full bg-white text-slate-700 border border-slate-200">
                    {colTasks.length}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {colTasks.map((t) => (
                    <div
                      key={t.id}
                      className="p-3 rounded-xl bg-white border border-slate-200 shadow-sm space-y-2"
                    >
                      <div className="flex items-center justify-between gap-1">
                        {t.sourceMeetingCode ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                            <FileText className="w-2.5 h-2.5" />
                            {t.sourceMeetingCode}
                          </span>
                        ) : (
                          <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                            TASK
                          </span>
                        )}
                        {t.deadline && (
                          <span className="text-[10px] font-mono text-slate-500">
                            Hạn: {t.deadline}
                          </span>
                        )}
                      </div>

                      <div className="text-xs font-bold text-slate-900 leading-snug">
                        {t.title}
                      </div>
                      {t.description && (
                        <p className="text-[11px] text-slate-500 line-clamp-2">{t.description}</p>
                      )}

                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                        <span className="text-[11px] font-medium text-slate-700 truncate">
                          {t.assigneeName}
                        </span>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            onClick={() => removeTask(t.id)}
                            title="Xóa công việc"
                            className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
                          >
                            <X className="w-3 h-3" />
                          </button>
                          <button
                            onClick={() => moveTask(t.id, nextStatusOf(t.status))}
                            title="Chuyển trạng thái tiếp theo"
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-slate-100 hover:bg-emerald-600 hover:text-white text-slate-700 text-[10px] font-semibold transition"
                          >
                            Chuyển <ArrowRight className="w-3 h-3" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Modal: New Project / Topic */}
      {showNewProject && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateProject}
            className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-slate-900">Thêm Dự án / Đề tài mới</h3>
              <button type="button" onClick={() => setShowNewProject(false)}>
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-600 block mb-1">
                  Tên Dự án / Đề tài *
                </label>
                <input
                  required
                  value={newProject.name}
                  onChange={(e) => setNewProject({ ...newProject, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-600 block mb-1">Phân loại</label>
                  <select
                    value={newProject.category}
                    onChange={(e) => setNewProject({ ...newProject, category: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  >
                    {CATEGORY_OPTIONS.filter((o) => o.value !== 'ALL').map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-slate-600 block mb-1">Người phụ trách</label>
                  <input
                    value={newProject.leadName}
                    onChange={(e) => setNewProject({ ...newProject, leadName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-600 block mb-1">
                    Khách hàng / Khoa
                  </label>
                  <input
                    value={newProject.clientName}
                    onChange={(e) => setNewProject({ ...newProject, clientName: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-600 block mb-1">
                    Ngân sách dự kiến (VNĐ)
                  </label>
                  <input
                    type="number"
                    value={newProject.budget}
                    onChange={(e) => setNewProject({ ...newProject, budget: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
              </div>
              <div>
                <label className="font-semibold text-slate-600 block mb-1">Mô tả & Yêu cầu</label>
                <textarea
                  rows={2}
                  value={newProject.description}
                  onChange={(e) => setNewProject({ ...newProject, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <label className="flex items-center gap-2 font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={newProject.isPaidForInterns}
                  onChange={(e) =>
                    setNewProject({ ...newProject, isPaidForInterns: e.target.checked })
                  }
                />
                Dự án có phí (sinh viên tham gia được chấm công bồi dưỡng)
              </label>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewProject(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-500"
              >
                Tạo mới
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: New Task */}
      {showNewTask && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateTask}
            className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-slate-900">Thêm Đầu việc mới</h3>
              <button type="button" onClick={() => setShowNewTask(false)}>
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-slate-600 block mb-1">
                  Nội dung công việc *
                </label>
                <input
                  required
                  value={newTask.title}
                  onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-600 block mb-1">
                    Người phụ trách *
                  </label>
                  <input
                    required
                    value={newTask.assigneeName}
                    onChange={(e) => setNewTask({ ...newTask, assigneeName: e.target.value })}
                    placeholder="VD: Khánh, Tâm..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-600 block mb-1">Hạn hoàn thành</label>
                  <input
                    type="date"
                    value={newTask.deadline}
                    onChange={(e) => setNewTask({ ...newTask, deadline: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
              </div>
              <div>
                <label className="font-semibold text-slate-600 block mb-1">Thuộc Dự án / Đề tài</label>
                <select
                  value={newTask.projectId}
                  onChange={(e) => setNewTask({ ...newTask, projectId: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                >
                  <option value="">-- Công việc chung --</option>
                  {projects.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.code} - {p.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="font-semibold text-slate-600 block mb-1">Kết quả yêu cầu</label>
                <textarea
                  rows={2}
                  value={newTask.description}
                  onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowNewTask(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl text-xs font-semibold bg-indigo-600 text-white hover:bg-indigo-500"
              >
                Lưu công việc
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
