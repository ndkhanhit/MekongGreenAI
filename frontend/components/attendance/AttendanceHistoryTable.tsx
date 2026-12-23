'use client';

import React from 'react';
import { Clock, Wifi, Smartphone, CheckCircle2, AlertCircle } from 'lucide-react';
import { vnAttendanceMethod, vnAttendanceStatus } from '../../lib/vn-labels';

export interface AttendanceHistoryRow {
  id: string;
  workDate: string;
  checkInTime?: string | null;
  checkOutTime?: string | null;
  workingHours: number;
  totalWorkingHours: number;
  breakHours?: number;
  overtimeHours: number;
  method: string;
  verifiedIp?: string | null;
  verifiedRouter?: string | null;
  qrSessionId?: string | null;
  status: string;
  device?: {
    id: string;
    deviceName: string;
  } | null;
}

export interface AttendanceHistoryTableProps {
  records: AttendanceHistoryRow[];
  summary: {
    totalDays: number;
    totalWorkingHours: number;
    totalOvertimeHours: number;
    lateDays: number;
    incompleteDays: number;
  };
  isLoading?: boolean;
}

export const AttendanceHistoryTable: React.FC<AttendanceHistoryTableProps> = ({
  records,
  summary,
  isLoading = false,
}) => {
  const formatTime = (iso?: string | null) => {
    if (!iso) return '—';
    return new Date(iso).toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
  };

  return (
    <div className="tech-card rounded-2xl overflow-hidden border border-slate-200/90">
      <div className="p-5 border-b border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.15em] text-indigo-600 font-semibold">
            UC-04.9 // BẢNG CÔNG CÁ NHÂN
          </span>
          <h3 className="text-base font-bold text-slate-900">
            Lịch sử Chấm công Cá nhân & Tổng hợp Giờ làm việc
          </h3>
        </div>

        <div className="flex flex-wrap gap-3 text-xs">
          <div className="px-3 py-1.5 rounded-xl bg-slate-100 border border-slate-200">
            <span className="text-slate-500">Số ngày công: </span>
            <strong className="font-mono text-slate-900">{summary.totalDays}</strong>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200">
            <span className="text-emerald-700">Tổng giờ làm: </span>
            <strong className="font-mono text-emerald-900">
              {summary.totalWorkingHours} giờ
            </strong>
          </div>
          <div className="px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200">
            <span className="text-indigo-700">Giờ OT: </span>
            <strong className="font-mono text-indigo-900">
              {summary.totalOvertimeHours} giờ
            </strong>
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-950 text-slate-300 text-[10px] font-mono uppercase tracking-wider">
              <th className="py-3.5 px-4">NGÀY CÔNG</th>
              <th className="py-3.5 px-3">GIỜ VÀO (CHECK-IN)</th>
              <th className="py-3.5 px-3">GIỜ RA (CHECK-OUT)</th>
              <th className="py-3.5 px-3 text-right">TỔNG GIỜ LÀM</th>
              <th className="py-3.5 px-3">ROUTER WIFI / IP</th>
              <th className="py-3.5 px-3">THIẾT BỊ XÁC THỰC</th>
              <th className="py-3.5 px-4 text-right">TRẠNG THÁI</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/80 text-xs font-mono">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-slate-400 font-sans">
                  Đang tải lịch sử chấm công...
                </td>
              </tr>
            ) : records.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-10 text-center text-slate-500 font-sans">
                  Chưa có bản ghi chấm công nào cho tài khoản này. Hãy quét QR Check-in ở trên!
                </td>
              </tr>
            ) : (
              records.map((rec) => {
                const hrs =
                  Number(rec.totalWorkingHours) > 0
                    ? Number(rec.totalWorkingHours)
                    : Number(rec.workingHours);
                const isIncomplete = Boolean(rec.checkInTime && !rec.checkOutTime);

                return (
                  <tr key={rec.id} className="hover:bg-indigo-50/30 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-slate-900">
                      {rec.workDate.slice(0, 10)}
                    </td>
                    <td className="py-3.5 px-3 text-indigo-700 font-semibold">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-indigo-500" />
                        {formatTime(rec.checkInTime)}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-emerald-700 font-semibold">
                      {isIncomplete ? (
                        <span className="inline-flex items-center gap-1 text-amber-600">
                          <AlertCircle className="w-3.5 h-3.5" />
                          CHƯA CHECK-OUT
                        </span>
                      ) : (
                        formatTime(rec.checkOutTime)
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-right font-bold text-slate-900">
                      {hrs.toFixed(2)}h
                    </td>
                    <td className="py-3.5 px-3 font-sans">
                      <div className="inline-flex items-center gap-1.5 text-slate-800 font-medium">
                        <Wifi className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        <span>{rec.verifiedRouter || rec.method}</span>
                      </div>
                      <div className="text-[10px] font-mono text-slate-400">
                        {rec.verifiedIp || '127.0.0.1'}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 font-sans">
                      {rec.device ? (
                        <span className="inline-flex items-center gap-1.5 text-slate-700">
                          <Smartphone className="w-3.5 h-3.5 text-indigo-500" />
                          {rec.device.deviceName}
                        </span>
                      ) : (
                        <span className="text-slate-400 text-[11px]">
                          {vnAttendanceMethod(rec.method)}
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right font-sans">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                          rec.status === 'COMPLETED' || rec.status === 'ON_TIME'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : rec.status === 'LATE'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        <CheckCircle2 className="w-3 h-3" />
                        {vnAttendanceStatus(rec.status)}
                      </span>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
