'use client';

import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  CalendarRange,
  Send,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Clock3,
} from 'lucide-react';

export interface LeaveRequestFormProps {
  userId: string;
  remainingAnnualDays?: number;
  onSubmitted?: (createdRequest: any) => void;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

const REQUEST_TYPES = [
  { value: 'ANNUAL_LEAVE', label: 'Nghỉ phép năm (Hưởng nguyên lương)', tag: 'PHÉP NĂM' },
  { value: 'OVERTIME', label: 'Làm thêm giờ (OT)', tag: '1.5x–3.0x' },
  { value: 'WFH', label: 'Làm việc tại nhà (WFH)', tag: 'TỪ XA' },
  { value: 'SICK_LEAVE', label: 'Nghỉ ốm (Chế độ BHXH)', tag: 'BHXH' },
  { value: 'UNPAID_LEAVE', label: 'Nghỉ không hưởng lương', tag: 'KHÔNG LƯƠNG' },
  { value: 'MATERNITY_LEAVE', label: 'Nghỉ thai sản', tag: 'CHẾ ĐỘ' },
] as const;

export const LeaveRequestForm: React.FC<LeaveRequestFormProps> = ({
  userId,
  remainingAnnualDays = 12,
  onSubmitted,
}) => {
  const today = new Date().toISOString().slice(0, 10);
  const [availableDays, setAvailableDays] = useState(remainingAnnualDays);
  const [annualQuota, setAnnualQuota] = useState(15);
  const [requestType, setRequestType] = useState<
    'ANNUAL_LEAVE' | 'SICK_LEAVE' | 'UNPAID_LEAVE' | 'MATERNITY_LEAVE' | 'OVERTIME' | 'WFH'
  >('ANNUAL_LEAVE');
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [overtimeHours, setOvertimeHours] = useState(2);
  const [reason, setReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const loadLeaveBalance = useCallback(() => {
    if (!userId) return;
    fetch(`${API_BASE_URL}/leave/balance/${encodeURIComponent(userId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data && typeof data.remainingDays === 'number') {
          setAvailableDays(data.remainingDays);
          if (data.annualQuota) setAnnualQuota(Number(data.annualQuota));
        }
      })
      .catch(() => {});
  }, [userId]);

  useEffect(() => {
    loadLeaveBalance();
  }, [loadLeaveBalance]);

  const estimatedDays = useMemo(() => {
    if (requestType === 'OVERTIME') return 0;
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
      return 0;
    }
    let count = 0;
    const cur = new Date(start);
    while (cur <= end) {
      const dow = cur.getDay();
      if (dow !== 0 && dow !== 6) count += 1;
      cur.setDate(cur.getDate() + 1);
    }
    return Math.max(0.5, count);
  }, [startDate, endDate, requestType]);

  const isExceedingQuota =
    requestType === 'ANNUAL_LEAVE' && estimatedDays > availableDays;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (reason.trim().length < 5) {
      setErrorMessage('Vui lòng nhập lý do chi tiết (tối thiểu 5 ký tự).');
      return;
    }

    if (isExceedingQuota) {
      setErrorMessage(
        `Số ngày xin nghỉ (${estimatedDays} ngày) vượt quá số phép năm còn lại (${availableDays} ngày).`,
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const endpoint =
        requestType === 'OVERTIME'
          ? `${API_BASE_URL}/leave/overtime`
          : `${API_BASE_URL}/leave/requests`;

      const payload =
        requestType === 'OVERTIME'
          ? {
              userId,
              workDate: startDate,
              overtimeHours: Number(overtimeHours),
              reason: reason.trim(),
            }
          : {
              userId,
              requestType,
              startDate,
              endDate,
              totalDays: estimatedDays,
              reason: reason.trim(),
            };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const msg = Array.isArray(data.message)
          ? data.message.join(', ')
          : data.message;
        throw new Error(msg || `Không thể gửi đơn (${res.status})`);
      }

      setSuccessMessage(
        'Đã gửi đơn thành công! Thông báo đã được đồng bộ tới Line Manager qua Slack Webhook.',
      );
      setReason('');
      loadLeaveBalance();
      if (onSubmitted) onSubmitted(data);
    } catch (err) {
      setErrorMessage((err as Error).message || 'Lỗi kết nối máy chủ.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const quotaPercentage = Math.min(
    100,
    Math.round((availableDays / Math.max(1, annualQuota)) * 100),
  );

  return (
    <form
      onSubmit={handleSubmit}
      className="tech-card tech-card-hover rounded-2xl p-6 flex flex-col justify-between space-y-5"
    >
      <div className="space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600 text-white flex items-center justify-center shadow-sm shadow-indigo-500/20">
              <CalendarRange className="w-5 h-5" />
            </div>
            <div>
              <span className="text-[10px] font-mono uppercase tracking-[0.15em] text-indigo-600 font-semibold">
                UC-05 // ĐĂNG KÝ NGHỈ PHÉP & OT
              </span>
              <h3 className="text-base font-bold text-slate-900">
                Đăng ký Nghỉ phép, WFH & Làm thêm giờ
              </h3>
            </div>
          </div>

          <div className="px-3 py-1.5 rounded-xl bg-slate-950 text-white border border-slate-800 text-right font-mono">
            <div className="text-[9px] text-slate-400 font-sans uppercase tracking-wider">
              QUỸ PHÉP CÒN LẠI
            </div>
            <div className="text-xs font-bold text-cyan-400">
              {availableDays} / {annualQuota} ngày
            </div>
          </div>
        </div>

        {/* Visual Quota Meter */}
        <div className="space-y-1">
          <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-cyan-400 rounded-full transition-all duration-300"
              style={{ width: `${quotaPercentage}%` }}
            />
          </div>
        </div>

        {/* Segmented Type Selector */}
        <div>
          <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-500 mb-1.5">
            Phân loại đơn đăng ký
          </label>
          <select
            value={requestType}
            onChange={(e) => setRequestType(e.target.value as any)}
            className="w-full px-3.5 py-2.5 text-xs font-semibold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 transition-all"
          >
            {REQUEST_TYPES.map((rt) => (
              <option key={rt.value} value={rt.value}>
                [{rt.tag}] {rt.label}
              </option>
            ))}
          </select>
        </div>

        {/* Date Range Picker or Overtime Input */}
        {requestType === 'OVERTIME' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">
                Ngày thực hiện OT
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  setEndDate(e.target.value);
                }}
                className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">
                Số giờ đăng ký (Hours)
              </label>
              <div className="relative">
                <input
                  type="number"
                  min={0.5}
                  max={16}
                  step={0.5}
                  required
                  value={overtimeHours}
                  onChange={(e) => setOvertimeHours(Number(e.target.value))}
                  className="w-full px-3 py-2 text-xs font-mono font-bold bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
                />
                <Clock3 className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-2.5" />
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">
                  Từ ngày
                </label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => {
                    setStartDate(e.target.value);
                    if (e.target.value > endDate) {
                      setEndDate(e.target.value);
                    }
                  }}
                  className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold uppercase text-slate-500 mb-1">
                  Đến ngày
                </label>
                <input
                  type="date"
                  required
                  min={startDate}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>

            <div
              className={`px-3.5 py-2 rounded-xl border text-xs flex items-center justify-between ${
                isExceedingQuota
                  ? 'bg-rose-50 border-rose-200 text-rose-700'
                  : 'bg-slate-50/90 border-slate-200/80 text-slate-600'
              }`}
            >
              <span>Số ngày làm việc (trừ Thứ 7, CN):</span>
              <strong className="font-mono text-slate-900">{estimatedDays} ngày</strong>
            </div>
          </div>
        )}

        <div>
          <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">
            Lý do & Nội dung bàn giao *
          </label>
          <textarea
            rows={2}
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Nhập lý do nghỉ phép / mục tiêu công việc OT và người nhận bàn giao..."
            className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
          />
        </div>
      </div>

      {/* Submit & Feedback */}
      <div className="space-y-2.5">
        <button
          type="submit"
          disabled={isSubmitting || isExceedingQuota}
          className="w-full py-3.5 px-5 text-xs font-semibold uppercase tracking-wider text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-xl shadow-md shadow-indigo-500/15 flex items-center justify-between transition-all"
        >
          <span className="flex items-center gap-2">
            <Send className="w-3.5 h-3.5" />
            <span>
              {isSubmitting ? 'Đang đồng bộ Slack Webhook...' : 'Gửi yêu cầu phê duyệt'}
            </span>
          </span>
          <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-white/15">
            ĐỒNG BỘ SLACK
          </span>
        </button>

        {errorMessage && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {successMessage && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}
      </div>
    </form>
  );
};
