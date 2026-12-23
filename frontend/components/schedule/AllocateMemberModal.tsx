'use client';

import React, { useState, useEffect } from 'react';
import { OverAllocationAlert } from '../ui/OverAllocationAlert';

export interface CandidateMemberOption {
  userId: string;
  employeeCode: string;
  fullName: string;
  department: string;
  jobTitle: string;
  currentAllocationPercentage?: number;
}

export interface AllocateMemberModalProps {
  isOpen: boolean;
  projectId: string;
  projectName: string;
  candidates: CandidateMemberOption[];
  onClose: () => void;
  onAllocated: (result: any) => void;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export const AllocateMemberModal: React.FC<AllocateMemberModalProps> = ({
  isOpen,
  projectId,
  projectName,
  candidates,
  onClose,
  onAllocated,
}) => {
  const today = new Date().toISOString().slice(0, 10);
  const nextMonth = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
    .toISOString()
    .slice(0, 10);

  const [selectedUserId, setSelectedUserId] = useState<string>(
    candidates[0]?.userId || '',
  );
  const [projectRole, setProjectRole] = useState('Senior Backend Engineer');
  const [allocationPercentage, setAllocationPercentage] = useState<number>(50);
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(nextMonth);
  const [currentAllocation, setCurrentAllocation] = useState<number>(0);
  const [overlappingSchedules, setOverlappingSchedules] = useState<any[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!selectedUserId && candidates.length > 0) {
      setSelectedUserId(candidates[0].userId);
    }
  }, [candidates, selectedUserId]);

  useEffect(() => {
    if (!isOpen || !selectedUserId || !startDate || !endDate) return;

    const query = new URLSearchParams({
      userId: selectedUserId,
      startDate,
      endDate,
      additionalPercentage: String(allocationPercentage),
    });

    fetch(`${API_BASE_URL}/projects/allocation/check?${query.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          setCurrentAllocation(Number(data.currentAllocationPercentage || 0));
          setOverlappingSchedules(data.overlappingSchedules || []);
        }
      })
      .catch(() => {
        const candidate = candidates.find((c) => c.userId === selectedUserId);
        setCurrentAllocation(candidate?.currentAllocationPercentage ?? 0);
      });
  }, [isOpen, selectedUserId, startDate, endDate, allocationPercentage, candidates]);

  if (!isOpen) return null;

  const selectedCandidate = candidates.find((c) => c.userId === selectedUserId);
  const totalAllocation = currentAllocation + allocationPercentage;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const res = await fetch(`${API_BASE_URL}/projects/${projectId}/members`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: selectedUserId,
          projectRole,
          allocationPercentage,
          startDate,
          endDate,
          isBillable: true,
          force_allocate: totalAllocation > 100,
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || `Không thể gán nhân sự (${res.status})`);
      }

      onAllocated(data);
      onClose();
    } catch (err) {
      setErrorMessage((err as Error).message || 'Lỗi kết nối máy chủ.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="p-5 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Phân công Nguồn lực vào Dự án
            </h3>
            <p className="text-xs text-slate-500">Dự án: {projectName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 text-sm font-semibold px-2 py-1"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {errorMessage && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {errorMessage}
            </div>
          )}

          {/* Member Selector */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Chọn Kỹ sư / Nhân sự *
            </label>
            <select
              required
              value={selectedUserId}
              onChange={(e) => setSelectedUserId(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            >
              {candidates.map((cand) => (
                <option key={cand.userId} value={cand.userId}>
                  [{cand.employeeCode}] {cand.fullName} — {cand.jobTitle} (Hiện tại:{' '}
                  {cand.currentAllocationPercentage ?? 0}%)
                </option>
              ))}
            </select>
          </div>

          {/* Role Input */}
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Vai trò trong dự án
            </label>
            <input
              type="text"
              required
              value={projectRole}
              onChange={(e) => setProjectRole(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          {/* Date Range */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Ngày bắt đầu *
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Ngày kết thúc *
              </label>
              <input
                type="date"
                required
                min={startDate}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          {/* Allocation Percentage Slider */}
          <div className="space-y-2 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-700">
                Mức phân bổ thời gian (Allocation %):
              </span>
              <span
                className={`text-sm font-bold px-2.5 py-0.5 rounded-full ${
                  totalAllocation > 100
                    ? 'bg-rose-100 text-rose-800'
                    : 'bg-indigo-100 text-indigo-800'
                }`}
              >
                +{allocationPercentage}% (Tổng: {totalAllocation}%)
              </span>
            </div>

            <input
              type="range"
              min={10}
              max={150}
              step={5}
              value={allocationPercentage}
              onChange={(e) => setAllocationPercentage(Number(e.target.value))}
              className="w-full accent-indigo-600 cursor-pointer"
            />

            <div className="flex justify-between text-[11px] text-slate-400 font-mono">
              <span>10%</span>
              <span>50%</span>
              <span>100% (Toàn thời gian)</span>
              <span>150%</span>
            </div>
          </div>

          {/* Red Alert when Over-Allocated (> 100%) */}
          <OverAllocationAlert
            engineerName={selectedCandidate?.fullName || 'Kỹ sư'}
            currentAllocationPercentage={currentAllocation}
            additionalAllocationPercentage={allocationPercentage}
            totalAllocationPercentage={totalAllocation}
            overlappingProjects={overlappingSchedules}
          />

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={`px-5 py-2 text-xs font-semibold text-white rounded-lg ${
                totalAllocation > 100
                  ? 'bg-rose-600 hover:bg-rose-700'
                  : 'bg-indigo-600 hover:bg-indigo-700'
              } disabled:opacity-50`}
            >
              {isSubmitting
                ? 'Đang lưu...'
                : totalAllocation > 100
                ? 'Xác nhận ép phân công (Quá tải)'
                : 'Phân công vào dự án'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
