'use client';

import React, { useMemo } from 'react';
import { vnProjectStatus } from '../../lib/vn-labels';

export interface GanttScheduleBar {
  id: string;
  userId: string;
  employeeCode: string;
  fullName: string;
  projectRole: string;
  allocationPercentage: number;
  startDate: string;
  endDate: string;
  totalUserAllocation?: number;
}

export interface GanttProjectRow {
  id: string;
  code: string;
  name: string;
  clientName?: string;
  startDate: string;
  endDate?: string;
  status: string;
  schedules: GanttScheduleBar[];
}

export interface GanttResourceChartProps {
  projects: GanttProjectRow[];
  timelineStart?: string;
  timelineEnd?: string;
  onOpenAllocateModal?: (project: GanttProjectRow) => void;
}

export const GanttResourceChart: React.FC<GanttResourceChartProps> = ({
  projects,
  timelineStart,
  timelineEnd,
  onOpenAllocateModal,
}) => {
  const { minDate, maxDate, totalDays, weekMarkers } = useMemo(() => {
    const now = new Date();
    const defaultStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const defaultEnd = new Date(now.getFullYear(), now.getMonth() + 3, 0);

    const start = timelineStart ? new Date(timelineStart) : defaultStart;
    const end = timelineEnd ? new Date(timelineEnd) : defaultEnd;
    const diffDays = Math.max(
      14,
      Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)),
    );

    const markers: string[] = [];
    const cur = new Date(start);
    while (cur <= end) {
      markers.push(cur.toISOString().slice(5, 10));
      cur.setDate(cur.getDate() + 7);
    }

    return {
      minDate: start,
      maxDate: end,
      totalDays: diffDays,
      weekMarkers: markers,
    };
  }, [timelineStart, timelineEnd]);

  const computeBarStyle = (startStr: string, endStr?: string) => {
    const s = new Date(startStr);
    const e = endStr ? new Date(endStr) : maxDate;

    const clampedStart = Math.max(minDate.getTime(), s.getTime());
    const clampedEnd = Math.min(maxDate.getTime(), e.getTime());

    const offsetDays = Math.max(
      0,
      (clampedStart - minDate.getTime()) / (1000 * 60 * 60 * 24),
    );
    const durationDays = Math.max(
      2,
      (clampedEnd - clampedStart) / (1000 * 60 * 60 * 24),
    );

    const leftPercent = Math.min(96, Math.max(0, (offsetDays / totalDays) * 100));
    const widthPercent = Math.min(
      100 - leftPercent,
      Math.max(4, (durationDays / totalDays) * 100),
    );

    return {
      left: `${leftPercent.toFixed(2)}%`,
      width: `${widthPercent.toFixed(2)}%`,
    };
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="p-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            Biểu đồ Gantt Tiến độ Dự án & Lịch Phân bổ Kỹ sư
          </h3>
          <p className="text-xs text-slate-500">
            Theo dõi lịch trình dự án, tỷ lệ % thời gian tham gia và cảnh báo quá tải nguồn lực
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-indigo-600 inline-block" /> Bình thường (≤ 100%)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded bg-rose-600 inline-block" /> Quá tải (&gt; 100%)
          </span>
        </div>
      </div>

      {/* Timeline Header */}
      <div className="grid grid-cols-12 bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
        <div className="col-span-4 p-3 border-r border-slate-200">
          Dự án / Kỹ sư phụ trách
        </div>
        <div className="col-span-8 p-3 flex justify-between font-mono text-[11px] text-slate-500">
          {weekMarkers.map((wm, idx) => (
            <span key={idx}>{wm}</span>
          ))}
        </div>
      </div>

      {/* Gantt Rows */}
      <div className="divide-y divide-slate-200">
        {projects.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Chưa có dữ liệu lịch trình dự án.
          </div>
        ) : (
          projects.map((project) => (
            <div key={project.id} className="divide-y divide-slate-100">
              {/* Project Summary Row */}
              <div className="grid grid-cols-12 items-center bg-slate-50/70">
                <div className="col-span-4 p-3.5 border-r border-slate-200 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-mono font-bold text-indigo-600">
                      [{project.code}] {vnProjectStatus(project.status)}
                    </div>
                    <div className="text-sm font-bold text-slate-900">
                      {project.name}
                    </div>
                  </div>
                  {onOpenAllocateModal && (
                    <button
                      type="button"
                      onClick={() => onOpenAllocateModal(project)}
                      className="px-2.5 py-1 text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-lg border border-indigo-200"
                    >
                      + Gán NS
                    </button>
                  )}
                </div>

                <div className="col-span-8 p-3.5 relative h-12">
                  <div
                    style={computeBarStyle(project.startDate, project.endDate)}
                    className="absolute top-3 h-6 rounded-lg bg-slate-800 text-white text-[11px] font-medium px-2.5 flex items-center truncate shadow-sm"
                  >
                    {project.name} ({project.startDate.slice(0, 10)} →{' '}
                    {project.endDate ? project.endDate.slice(0, 10) : 'Đang triển khai'})
                  </div>
                </div>
              </div>

              {/* Assigned Engineers Timeline Rows */}
              {project.schedules.map((sched) => {
                const totalLoad =
                  sched.totalUserAllocation ?? sched.allocationPercentage;
                const isOver = totalLoad > 100;

                return (
                  <div
                    key={sched.id}
                    className="grid grid-cols-12 items-center hover:bg-slate-50 transition-colors"
                  >
                    <div className="col-span-4 py-2.5 px-4 pl-7 border-r border-slate-200 flex items-center justify-between">
                      <div>
                        <div className="text-xs font-semibold text-slate-800">
                          {sched.fullName}{' '}
                          <span className="font-mono text-slate-400">
                            ({sched.employeeCode})
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {sched.projectRole}
                        </div>
                      </div>
                      <span
                        className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                          isOver
                            ? 'bg-rose-100 text-rose-800'
                            : 'bg-indigo-50 text-indigo-700'
                        }`}
                      >
                        {sched.allocationPercentage}%
                      </span>
                    </div>

                    <div className="col-span-8 p-2.5 relative h-10">
                      <div
                        style={computeBarStyle(sched.startDate, sched.endDate)}
                        className={`absolute top-2 h-6 rounded-md text-white text-[11px] font-semibold px-2 flex items-center justify-between truncate shadow-sm ${
                          isOver ? 'bg-rose-600' : 'bg-indigo-600'
                        }`}
                      >
                        <span className="truncate">
                          {sched.fullName} ({sched.allocationPercentage}%)
                        </span>
                        {isOver && (
                          <span className="ml-1 px-1 rounded bg-rose-900 text-[10px]">
                            QUÁ TẢI!
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ))
        )}
      </div>
    </div>
  );
};
