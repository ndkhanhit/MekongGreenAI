'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Cpu, Users, AlertTriangle, Plus } from 'lucide-react';
import {
  GanttResourceChart,
  GanttProjectRow,
} from '../../components/schedule/GanttResourceChart';
import { AllocateMemberModal } from '../../components/schedule/AllocateMemberModal';
import { OverAllocationAlert } from '../../components/ui/OverAllocationAlert';
import { vnDepartment } from '../../lib/vn-labels';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export default function ResourceSchedulePage() {
  const [projects, setProjects] = useState<GanttProjectRow[]>([]);
  const [benchList, setBenchList] = useState<any[]>([]);
  const [activeProject, setActiveProject] = useState<GanttProjectRow | null>(null);
  const [toastAlert, setToastAlert] = useState<any | null>(null);

  const loadScheduleData = useCallback(async () => {
    try {
      const [projRes, benchRes] = await Promise.all([
        fetch(`${API_BASE_URL}/projects`).then((r) => (r.ok ? r.json() : [])),
        fetch(`${API_BASE_URL}/projects/bench?threshold=200`).then((r) =>
          r.ok ? r.json() : [],
        ),
      ]);

      // Calculate total allocation per user across all projects
      const userLoadMap = new Map<string, number>();
      (projRes || []).forEach((p: any) => {
        (p.schedules || []).forEach((s: any) => {
          userLoadMap.set(
            s.userId,
            (userLoadMap.get(s.userId) || 0) + Number(s.allocationPercentage || 0),
          );
        });
      });

      const formattedProjects: GanttProjectRow[] = (projRes || []).map((p: any) => ({
        id: p.id,
        code: p.code,
        name: p.name,
        clientName: p.clientName,
        startDate: p.startDate,
        endDate: p.endDate,
        status: p.status,
        schedules: (p.schedules || []).map((s: any) => ({
          id: s.id,
          userId: s.userId,
          employeeCode: s.user?.employeeCode || '',
          fullName: s.user?.fullName || 'Kỹ sư',
          projectRole: s.projectRole,
          allocationPercentage: s.allocationPercentage,
          startDate: s.startDate,
          endDate: s.endDate,
          totalUserAllocation: userLoadMap.get(s.userId) || s.allocationPercentage,
        })),
      }));

      setProjects(formattedProjects);
      setBenchList(Array.isArray(benchRes) ? benchRes : []);
    } catch {
      // Ignore transient network errors
    }
  }, []);

  useEffect(() => {
    loadScheduleData();
  }, [loadScheduleData]);

  return (
    <main className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Dark Obsidian Command Header */}
      <div className="bg-tech-grid-dark text-white rounded-2xl p-6 border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xl">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.15em] text-cyan-400">
            UC-06 // LẬP LỊCH DỰ ÁN & PHÂN BỔ NGUỒN LỰC
          </span>
          <h1 className="text-2xl font-bold text-white mt-0.5">
            Lập lịch Dự án & Phân bổ Nguồn lực Kỹ sư
          </h1>
          <p className="text-xs text-slate-400">
            Theo dõi tiến độ dự án trên biểu đồ Gantt, kiểm soát danh sách kỹ sư rảnh rỗi và cảnh báo quá tải (&gt; 100%)
          </p>
        </div>

        {projects[0] && (
          <button
            type="button"
            onClick={() => setActiveProject(projects[0])}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-400 text-slate-950 text-xs font-bold uppercase tracking-wider shadow-lg shadow-cyan-500/15"
          >
            <Plus className="w-4 h-4" />
            <span>Phân công Kỹ sư vào Dự án</span>
          </button>
        )}
      </div>

      {toastAlert && (
        <OverAllocationAlert
          engineerName={toastAlert.engineerName}
          currentAllocationPercentage={toastAlert.currentAllocationPercentage}
          additionalAllocationPercentage={toastAlert.additionalAllocationPercentage}
          totalAllocationPercentage={toastAlert.totalAllocationPercentage}
          overlappingProjects={toastAlert.overlappingSchedules}
          onDismiss={() => setToastAlert(null)}
        />
      )}

      <GanttResourceChart
        projects={projects}
        onOpenAllocateModal={(proj) => setActiveProject(proj)}
      />

      {/* Bench & Capacity Telemetry Grid */}
      <div className="tech-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
          <div>
            <span className="text-[10px] uppercase tracking-wider text-indigo-600 font-semibold">
              DANH SÁCH NGUỒN LỰC RẢNH RỖI & TẢI CÔNG VIỆC
            </span>
            <h3 className="text-base font-bold text-slate-900">
              Danh sách Nguồn lực & Mức phân bổ Hiện tại ({benchList.length})
            </h3>
          </div>
          <span className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
            <Users className="w-4 h-4 text-indigo-600" />
            Quỹ nguồn lực
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {benchList.map((member) => {
            const load = Number(member.currentAllocationPercentage || 0);
            const isOver = load > 100;
            const barWidth = Math.min(100, load);

            return (
              <div
                key={member.userId}
                className={`p-4 rounded-xl border transition-all space-y-3 ${
                  isOver
                    ? 'bg-rose-50/50 border-rose-300'
                    : 'bg-slate-50/80 border-slate-200/90 hover:border-indigo-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-[10px] font-mono text-slate-400">
                      {member.employeeCode}
                    </div>
                    <div className="text-sm font-bold text-slate-900">
                      {member.fullName}
                    </div>
                    <div className="text-xs text-slate-500">
                      {member.jobTitle} • {vnDepartment(member.department)}
                    </div>
                  </div>

                  <span
                    className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${
                      isOver
                        ? 'bg-rose-100 text-rose-800 border-rose-300'
                        : load === 0
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-indigo-50 text-indigo-700 border-indigo-200'
                    }`}
                  >
                    {isOver ? (
                      <span className="inline-flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" /> Quá tải {load}%
                      </span>
                    ) : (
                      `Còn trống ${member.availableCapacityPercentage}%`
                    )}
                  </span>
                </div>

                <div className="space-y-1 text-[10px]">
                  <div className="flex justify-between text-slate-500">
                    <span>Mức phân bổ hiện tại</span>
                    <strong className={`font-mono ${isOver ? 'text-rose-600' : 'text-slate-900'}`}>
                      {load}% / 100%
                    </strong>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
                    <div
                      style={{ width: `${barWidth}%` }}
                      className={`h-full rounded-full ${
                        isOver
                          ? 'bg-rose-600'
                          : load === 0
                          ? 'bg-emerald-500'
                          : 'bg-indigo-600'
                      }`}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <AllocateMemberModal
        isOpen={Boolean(activeProject)}
        projectId={activeProject?.id || ''}
        projectName={activeProject?.name || ''}
        candidates={benchList}
        onClose={() => setActiveProject(null)}
        onAllocated={(result) => {
          if (result?.allocationEvaluation?.isOverAllocated) {
            setToastAlert({
              engineerName: result.schedule?.user?.fullName || 'Kỹ sư',
              ...result.allocationEvaluation,
            });
          }
          loadScheduleData();
        }}
      />
    </main>
  );
}
