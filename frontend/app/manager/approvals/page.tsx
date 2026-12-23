'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  CheckCircle2,
  XCircle,
  Clock,
  Slack,
  CalendarClock,
  Filter,
  MessageSquare,
} from 'lucide-react';
import {
  vnLeaveType,
  vnApprovalStatus,
  vnDepartment,
} from '../../../lib/vn-labels';

export interface LeaveApprovalItem {
  id: string;
  userId: string;
  requestType: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  overtimeHours: number;
  reason: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';
  approverComment?: string;
  slackNotified?: boolean;
  createdAt: string;
  user: {
    id: string;
    employeeCode: string;
    fullName: string;
    email: string;
    department: string;
    jobTitle?: string;
    annualLeaveQuota: number;
  };
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export default function ManagerApprovalsDashboardPage() {
  const [requests, setRequests] = useState<LeaveApprovalItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [comments, setComments] = useState<Record<string, string>>({});
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const fetchRequests = useCallback(async () => {
    setIsLoading(true);
    try {
      const query = statusFilter !== 'ALL' ? `?status=${statusFilter}` : '';
      const res = await fetch(`${API_BASE_URL}/leave/requests${query}`);
      if (res.ok) {
        const data = await res.json();
        setRequests(Array.isArray(data) ? data : []);
      }
    } catch {
      // Keep current list on transient network error
    } finally {
      setIsLoading(false);
    }
  }, [statusFilter]);

  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  const handleDecision = async (
    requestId: string,
    decision: 'APPROVED' | 'REJECTED',
  ) => {
    setProcessingId(requestId);
    try {
      const res = await fetch(`${API_BASE_URL}/leave/requests/${requestId}/decision`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          approverId: '00000000-0000-0000-0000-000000000002',
          status: decision,
          approverComment: comments[requestId] || undefined,
        }),
      });
      if (res.ok) {
        await fetchRequests();
      }
    } finally {
      setProcessingId(null);
    }
  };

  const pendingCount = requests.filter((r) => r.status === 'PENDING').length;
  const approvedCount = requests.filter((r) => r.status === 'APPROVED').length;
  const rejectedCount = requests.filter((r) => r.status === 'REJECTED').length;

  return (
    <main className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Dark Obsidian Command Header */}
      <div className="bg-tech-grid-dark text-white rounded-2xl p-6 border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xl">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.15em] text-cyan-400">
            UC-05 // LUỒNG PHÊ DUYỆT QUẢN LÝ TRỰC TIẾP
          </span>
          <h1 className="text-2xl font-bold text-white mt-0.5">
            Phê duyệt Nghỉ phép, WFH & Làm thêm giờ (OT)
          </h1>
          <p className="text-xs text-slate-400">
            Đồng bộ thời gian thực với quỹ phép năm và gửi thông báo tức thời qua Slack
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 bg-slate-900/90 p-1.5 rounded-xl border border-slate-800">
          <Filter className="w-3.5 h-3.5 text-slate-400 ml-2 mr-1" />
          {[
            { key: 'ALL', label: 'Tất cả' },
            { key: 'PENDING', label: 'Chờ duyệt' },
            { key: 'APPROVED', label: 'Đã duyệt' },
            { key: 'REJECTED', label: 'Từ chối' },
          ].map((st) => (
            <button
              key={st.key}
              type="button"
              onClick={() => setStatusFilter(st.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                statusFilter === st.key
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>
      </div>

      {/* Thống kê đơn từ */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="tech-card rounded-2xl p-4 border-l-4 border-l-amber-500 flex items-center justify-between">
          <div>
            <div className="text-[10px] font-semibold uppercase text-slate-400">
              Đang chờ phê duyệt
            </div>
            <div className="text-2xl font-mono font-bold text-slate-900 mt-1">
              {pendingCount}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
            <Clock className="w-5 h-5" />
          </div>
        </div>

        <div className="tech-card rounded-2xl p-4 border-l-4 border-l-emerald-500 flex items-center justify-between">
          <div>
            <div className="text-[10px] font-semibold uppercase text-slate-400">
              Đã phê duyệt
            </div>
            <div className="text-2xl font-mono font-bold text-emerald-700 mt-1">
              {approvedCount}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </div>
        </div>

        <div className="tech-card rounded-2xl p-4 border-l-4 border-l-rose-500 flex items-center justify-between">
          <div>
            <div className="text-[10px] font-semibold uppercase text-slate-400">
              Đã từ chối
            </div>
            <div className="text-2xl font-mono font-bold text-rose-700 mt-1">
              {rejectedCount}
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
            <XCircle className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Danh sách đơn */}
      <div className="tech-card rounded-2xl divide-y divide-slate-200/80 overflow-hidden">
        {isLoading ? (
          <div className="p-12 text-center text-xs text-slate-400">
            Đang đồng bộ danh sách đơn chờ duyệt...
          </div>
        ) : requests.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            Không có đơn xin nghỉ phép hoặc OT nào trong danh sách lọc.
          </div>
        ) : (
          requests.map((item) => (
            <div
              key={item.id}
              className="p-5 hover:bg-slate-50/70 transition-colors flex flex-col lg:flex-row lg:items-center justify-between gap-4"
            >
              <div className="space-y-2 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-slate-900 text-cyan-400">
                    {item.user?.employeeCode}
                  </span>
                  <span className="font-bold text-slate-900 text-sm">
                    {item.user?.fullName || 'Nhân viên'}
                  </span>
                  <span className="text-xs text-slate-400">•</span>
                  <span className="text-xs text-slate-600 font-medium">
                    {vnDepartment(item.user?.department)}
                  </span>
                  <span className="px-2.5 py-0.5 text-[10px] font-bold rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                    {vnLeaveType(item.requestType)}
                  </span>
                  <span
                    className={`px-2.5 py-0.5 text-[10px] font-bold rounded-full border ${
                      item.status === 'APPROVED'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : item.status === 'REJECTED'
                        ? 'bg-rose-50 text-rose-700 border-rose-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}
                  >
                    {vnApprovalStatus(item.status)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] text-slate-400">
                    <Slack className="w-3 h-3 text-indigo-500" />
                    Đã đồng bộ Slack
                  </span>
                </div>

                <div className="text-xs text-slate-600 flex items-center gap-2">
                  <CalendarClock className="w-3.5 h-3.5 text-indigo-600" />
                  {item.requestType === 'OVERTIME' ? (
                    <span>
                      Ngày làm thêm: <strong className="font-mono text-slate-900">{item.startDate.slice(0, 10)}</strong> • Thời lượng:{' '}
                      <strong className="font-mono text-indigo-600">{item.overtimeHours} giờ</strong>
                    </span>
                  ) : (
                    <span>
                      Thời gian: <strong className="font-mono text-slate-900">{item.startDate.slice(0, 10)}</strong> →{' '}
                      <strong className="font-mono text-slate-900">{item.endDate.slice(0, 10)}</strong> ({item.totalDays} ngày làm việc)
                    </span>
                  )}
                </div>

                <div className="text-xs text-slate-700 bg-slate-50 px-3.5 py-2.5 rounded-xl border border-slate-200/80 flex items-start gap-2">
                  <MessageSquare className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0" />
                  <div>
                    <span className="font-semibold text-slate-900">Lý do: </span>
                    {item.reason}
                    {item.approverComment && (
                      <div className="text-[11px] text-indigo-600 mt-1">
                        Ghi chú quản lý: {item.approverComment}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {item.status === 'PENDING' && (
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 min-w-[340px]">
                  <input
                    type="text"
                    placeholder="Nhập ghi chú duyệt hoặc lý do từ chối..."
                    value={comments[item.id] || ''}
                    onChange={(e) =>
                      setComments((prev) => ({ ...prev, [item.id]: e.target.value }))
                    }
                    className="flex-1 px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
                  />
                  <button
                    type="button"
                    disabled={processingId === item.id}
                    onClick={() => handleDecision(item.id, 'APPROVED')}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-sm disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Phê duyệt</span>
                  </button>
                  <button
                    type="button"
                    disabled={processingId === item.id}
                    onClick={() => handleDecision(item.id, 'REJECTED')}
                    className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-sm disabled:opacity-50"
                  >
                    <XCircle className="w-3.5 h-3.5" />
                    <span>Từ chối</span>
                  </button>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </main>
  );
}
