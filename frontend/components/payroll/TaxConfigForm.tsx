'use client';

import React, { useState, useEffect } from 'react';

export interface TaxConfigValues {
  personalDeduction: number;
  dependentDeduction: number;
  bhxhRate: number;
  bhytRate: number;
  bhtnRate: number;
  maxInsuranceSalary: number;
  overtimeMultiplierWeekday: number;
  standardWorkingDays: number;
}

export interface TaxConfigFormProps {
  initialConfig?: Partial<TaxConfigValues>;
  onSaved?: (updated: TaxConfigValues) => void;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export const TaxConfigForm: React.FC<TaxConfigFormProps> = ({
  initialConfig,
  onSaved,
}) => {
  const [personalDeduction, setPersonalDeduction] = useState(
    initialConfig?.personalDeduction ?? 11_000_000,
  );
  const [dependentDeduction, setDependentDeduction] = useState(
    initialConfig?.dependentDeduction ?? 4_400_000,
  );
  const [bhxhPercent, setBhxhPercent] = useState(
    (initialConfig?.bhxhRate ?? 0.08) * 100,
  );
  const [bhytPercent, setBhytPercent] = useState(
    (initialConfig?.bhytRate ?? 0.015) * 100,
  );
  const [bhtnPercent, setBhtnPercent] = useState(
    (initialConfig?.bhtnRate ?? 0.01) * 100,
  );
  const [maxInsuranceSalary, setMaxInsuranceSalary] = useState(
    initialConfig?.maxInsuranceSalary ?? 46_800_000,
  );
  const [overtimeMultiplierWeekday, setOvertimeMultiplierWeekday] = useState(
    initialConfig?.overtimeMultiplierWeekday ?? 1.5,
  );
  const [standardWorkingDays, setStandardWorkingDays] = useState(
    initialConfig?.standardWorkingDays ?? 22,
  );
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  useEffect(() => {
    fetch(`${API_BASE_URL}/payroll/tax-config`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          setPersonalDeduction(Number(data.personalDeduction));
          setDependentDeduction(Number(data.dependentDeduction));
          setBhxhPercent(Number(data.bhxhRate) * 100);
          setBhytPercent(Number(data.bhytRate) * 100);
          setBhtnPercent(Number(data.bhtnRate) * 100);
          setMaxInsuranceSalary(Number(data.maxInsuranceSalary));
          setOvertimeMultiplierWeekday(Number(data.overtimeMultiplierWeekday));
          setStandardWorkingDays(Number(data.standardWorkingDays));
        }
      })
      .catch(() => {});
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setStatusMessage(null);

    const payload: TaxConfigValues = {
      personalDeduction: Number(personalDeduction),
      dependentDeduction: Number(dependentDeduction),
      bhxhRate: Number((bhxhPercent / 100).toFixed(4)),
      bhytRate: Number((bhytPercent / 100).toFixed(4)),
      bhtnRate: Number((bhtnPercent / 100).toFixed(4)),
      maxInsuranceSalary: Number(maxInsuranceSalary),
      overtimeMultiplierWeekday: Number(overtimeMultiplierWeekday),
      standardWorkingDays: Number(standardWorkingDays),
    };

    try {
      const res = await fetch(`${API_BASE_URL}/payroll/tax-config`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        setStatusMessage('Đã lưu cấu hình Thuế TNCN & Bảo hiểm bắt buộc thành công!');
        if (onSaved) onSaved(payload);
      }
    } finally {
      setIsSaving(false);
    }
  };

  const totalInsurancePercent = (
    Number(bhxhPercent) +
    Number(bhytPercent) +
    Number(bhtnPercent)
  ).toFixed(2);

  return (
    <form
      onSubmit={handleSave}
      className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6 space-y-5"
    >
      <div className="flex items-center justify-between border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            Cấu hình Tham số Bảo hiểm, Thuế TNCN & Giảm trừ Gia cảnh
          </h3>
          <p className="text-xs text-slate-500">
            Áp dụng cho công thức tính lương tự động Gross to Net cuối tháng
          </p>
        </div>
        <span className="px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700">
          Tổng BH bắt buộc: {totalInsurancePercent}%
        </span>
      </div>

      {statusMessage && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-medium">
          {statusMessage}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Giảm trừ bản thân (VND/tháng)
          </label>
          <input
            type="number"
            step={100000}
            value={personalDeduction}
            onChange={(e) => setPersonalDeduction(Number(e.target.value))}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Giảm trừ người phụ thuộc (VND/người)
          </label>
          <input
            type="number"
            step={100000}
            value={dependentDeduction}
            onChange={(e) => setDependentDeduction(Number(e.target.value))}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Trần lương đóng BHXH/BHYT (VND)
          </label>
          <input
            type="number"
            step={500000}
            value={maxInsuranceSalary}
            onChange={(e) => setMaxInsuranceSalary(Number(e.target.value))}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Ngày công chuẩn / tháng
          </label>
          <input
            type="number"
            min={15}
            max={31}
            value={standardWorkingDays}
            onChange={(e) => setStandardWorkingDays(Number(e.target.value))}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Tỷ lệ BHXH nhân viên đóng (%)
          </label>
          <input
            type="number"
            step={0.1}
            min={0}
            max={30}
            value={bhxhPercent}
            onChange={(e) => setBhxhPercent(Number(e.target.value))}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Tỷ lệ BHYT nhân viên đóng (%)
          </label>
          <input
            type="number"
            step={0.1}
            min={0}
            max={15}
            value={bhytPercent}
            onChange={(e) => setBhytPercent(Number(e.target.value))}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Tỷ lệ BHTN nhân viên đóng (%)
          </label>
          <input
            type="number"
            step={0.1}
            min={0}
            max={10}
            value={bhtnPercent}
            onChange={(e) => setBhtnPercent(Number(e.target.value))}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-700 mb-1">
            Hệ số lương OT ngày thường (x)
          </label>
          <input
            type="number"
            step={0.1}
            min={1}
            max={5}
            value={overtimeMultiplierWeekday}
            onChange={(e) => setOvertimeMultiplierWeekday(Number(e.target.value))}
            className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
          />
        </div>
      </div>

      <div className="flex justify-end pt-3 border-t border-slate-100">
        <button
          type="submit"
          disabled={isSaving}
          className="px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl disabled:opacity-50"
        >
          {isSaving ? 'Đang lưu cấu hình...' : 'Lưu cấu hình công thức lương'}
        </button>
      </div>
    </form>
  );
};
