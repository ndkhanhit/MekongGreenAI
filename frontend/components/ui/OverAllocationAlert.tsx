'use client';

import React from 'react';

export interface OverAllocationAlertProps {
  engineerName: string;
  currentAllocationPercentage: number;
  additionalAllocationPercentage: number;
  totalAllocationPercentage: number;
  overlappingProjects?: Array<{
    projectCode: string;
    projectName: string;
    allocationPercentage: number;
    startDate: string;
    endDate: string;
  }>;
  onDismiss?: () => void;
}

export const OverAllocationAlert: React.FC<OverAllocationAlertProps> = ({
  engineerName,
  currentAllocationPercentage,
  additionalAllocationPercentage,
  totalAllocationPercentage,
  overlappingProjects = [],
  onDismiss,
}) => {
  if (totalAllocationPercentage <= 100) {
    return null;
  }

  const excessPercentage = totalAllocationPercentage - 100;

  return (
    <div
      role="alert"
      className="rounded-xl bg-rose-50 border-2 border-rose-500 p-4 text-rose-900 shadow-md space-y-2"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center justify-center w-6 h-6 rounded-full bg-rose-600 text-white font-bold text-xs">
            !
          </span>
          <h4 className="text-sm font-bold text-rose-800 uppercase tracking-wide">
            Cảnh báo Quá tải Nguồn lực: Vượt quá 100% thời gian!
          </h4>
        </div>
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            className="text-rose-600 hover:text-rose-800 text-xs font-semibold px-2 py-0.5 rounded"
          >
            Đóng
          </button>
        )}
      </div>

      <p className="text-xs text-rose-800 leading-relaxed">
        Kỹ sư <strong>{engineerName}</strong> hiện đã có{' '}
        <strong>{currentAllocationPercentage}%</strong> lịch phân bổ. Khi cộng thêm{' '}
        <strong>{additionalAllocationPercentage}%</strong>, tổng tải công việc đạt{' '}
        <span className="px-1.5 py-0.5 rounded bg-rose-600 text-white font-bold">
          {totalAllocationPercentage}%
        </span>{' '}
        (vượt chuẩn <strong>+{excessPercentage}%</strong>).
      </p>

      {overlappingProjects.length > 0 && (
        <div className="pt-2 border-t border-rose-200 space-y-1">
          <div className="text-[11px] font-semibold text-rose-700">
            Các dự án đang trùng lịch trong giai đoạn này:
          </div>
          <ul className="text-xs text-rose-800 space-y-1">
            {overlappingProjects.map((proj, idx) => (
              <li key={idx} className="flex items-center justify-between">
                <span>
                  • <strong>[{proj.projectCode}]</strong> {proj.projectName} (
                  {proj.startDate} → {proj.endDate})
                </span>
                <span className="font-mono font-semibold">
                  {proj.allocationPercentage}%
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
};
