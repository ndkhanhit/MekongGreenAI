'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  Play,
  Sliders,
  Download,
  Lock,
  Wallet,
  ShieldCheck,
  TrendingUp,
  CheckCircle2,
} from 'lucide-react';
import { TaxConfigForm } from '../../../components/payroll/TaxConfigForm';
import { DownloadService } from '../../../services/download.service';
import { vnDepartment } from '../../../lib/vn-labels';

export interface PayrollSlipRow {
  id: string;
  userId: string;
  month: number;
  year: number;
  workingDays: number;
  standardWorkingDays: number;
  baseSalary: number;
  allowances: number;
  overtimeHours: number;
  overtimePay: number;
  grossSalary: number;
  bhxhAmount: number;
  bhytAmount: number;
  bhtnAmount: number;
  totalInsurance: number;
  personalDeduction: number;
  dependentDeduction: number;
  taxableIncome: number;
  personalIncomeTax: number;
  netSalary: number;
  status: string;
  user?: {
    id: string;
    employeeCode: string;
    fullName: string;
    email: string;
    department: string;
    jobTitle?: string;
    dependentsCount?: number;
  };
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export default function HrPayrollMasterPage() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [slips, setSlips] = useState<PayrollSlipRow[]>([]);
  const [summary, setSummary] = useState({
    totalEmployees: 0,
    totalGrossSalary: 0,
    totalInsurance: 0,
    totalPersonalIncomeTax: 0,
    totalNetSalary: 0,
    warningCount: 0,
    isLocked: false,
  });
  const [showTaxConfig, setShowTaxConfig] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isRunningBatch, setIsRunningBatch] = useState(false);
  const [isApproving, setIsApproving] = useState(false);
  const [downloadingUserId, setDownloadingUserId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const formatVnd = (val: number) =>
    new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0,
    }).format(Number(val || 0));

  const fetchPayrollSlips = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch(
        `${API_BASE_URL}/payroll/slips?month=${month}&year=${year}`,
      );
      if (res.ok) {
        const body = await res.json();
        setSlips(body.data || []);
        if (body.summary) setSummary(body.summary);
      }
    } catch {
      // Ignore transient errors
    } finally {
      setIsLoading(false);
    }
  }, [month, year]);

  useEffect(() => {
    fetchPayrollSlips();
  }, [fetchPayrollSlips]);

  const handleRunMonthlyPayroll = async () => {
    setIsRunningBatch(true);
    setToastMessage(null);
    try {
      const res = await fetch(`${API_BASE_URL}/payroll/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ month, year }),
      });
      if (res.ok) {
        await fetchPayrollSlips();
        setToastMessage(
          `Đã tổng hợp công, OT và tính lại bảng lương Gross-to-Net kỳ ${month}/${year} thành công (Trạng thái DRAFT)!`,
        );
      } else {
        const errBody = await res.json().catch(() => ({}));
        setToastMessage(errBody.message || `Không thể chạy lại bảng lương (${res.status}).`);
      }
    } finally {
      setIsRunningBatch(false);
    }
  };

  const handleApprovePayroll = async () => {
    setIsApproving(true);
    setToastMessage(null);
    try {
      const res = await fetch(`${API_BASE_URL}/payroll/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ month, year }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok) {
        await fetchPayrollSlips();
        setToastMessage(
          body.message || `Đã chốt và khóa sổ kỳ lương T${month}/${year} (APPROVED)!`,
        );
      }
    } finally {
      setIsApproving(false);
    }
  };

  const handleDownloadRowPdf = async (slip: PayrollSlipRow) => {
    setDownloadingUserId(slip.userId);
    setToastMessage(null);
    try {
      const res = await DownloadService.downloadEncryptedPayslipPdf({
        userId: slip.userId,
        month: slip.month,
        year: slip.year,
      });
      setToastMessage(
        `Đã tải xuống ${res.filename} (${slip.user?.fullName}). Mật khẩu mở PDF: ${res.passwordHint}`,
      );
    } finally {
      setDownloadingUserId(null);
    }
  };

  return (
    <main className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Dark Obsidian Command Header */}
      <div className="bg-tech-grid-dark text-white rounded-2xl p-6 border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xl">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.15em] text-cyan-400">
            UC-07 & UC-08 // HỆ THỐNG TÍNH LƯƠNG TỰ ĐỘNG GROSS-TO-NET
          </span>
          <h1 className="text-2xl font-bold text-white mt-0.5">
            Bảng lương Tổng hợp & Cấu hình Thuế TNCN / Bảo hiểm
          </h1>
          <p className="text-xs text-slate-400">
            Tự động tổng hợp ngày công, OT, BHXH/BHYT/BHTN (10.5%), giảm trừ gia cảnh và xuất Phiếu lương PDF mã hóa
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <select
            value={month}
            onChange={(e) => setMonth(Number(e.target.value))}
            className="px-3 py-2 text-xs font-bold border border-slate-700 rounded-xl bg-slate-900 text-white"
          >
            {Array.from({ length: 12 }, (_, i) => i + 1).map((m) => (
              <option key={m} value={m}>
                Tháng {String(m).padStart(2, '0')}
              </option>
            ))}
          </select>

          <select
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
            className="px-3 py-2 text-xs font-bold border border-slate-700 rounded-xl bg-slate-900 text-white"
          >
            {[2025, 2026, 2027].map((y) => (
              <option key={y} value={y}>
                Năm {y}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowTaxConfig((prev) => !prev)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-200 bg-slate-900 border border-slate-700 hover:border-cyan-400 rounded-xl transition-colors"
          >
            <Sliders className="w-3.5 h-3.5 text-cyan-400" />
            <span>{showTaxConfig ? 'Ẩn cấu hình Thuế & BH' : 'Cấu hình Thuế & BH'}</span>
          </button>

          <button
            type="button"
            disabled={isRunningBatch || summary.isLocked}
            onClick={handleRunMonthlyPayroll}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold uppercase tracking-wider text-slate-950 bg-gradient-to-r from-cyan-400 to-emerald-400 hover:from-cyan-300 hover:to-emerald-300 disabled:opacity-50 rounded-xl shadow-lg shadow-cyan-500/15"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>
              {summary.isLocked
                ? `Kỳ T${month}/${year} đã khóa sổ`
                : isRunningBatch
                ? 'Đang tính bảng lương...'
                : `Chạy bảng lương T${month}/${year}`}
            </span>
          </button>

          {!summary.isLocked && slips.length > 0 && (
            <button
              type="button"
              disabled={isApproving}
              onClick={handleApprovePayroll}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold uppercase tracking-wider text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 rounded-xl shadow-md"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{isApproving ? 'Đang khóa sổ...' : 'Chốt & Khóa kỳ lương'}</span>
            </button>
          )}
        </div>
      </div>

      {toastMessage && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2 font-medium">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Cấu hình thuế & bảo hiểm */}
      {showTaxConfig && <TaxConfigForm onSaved={() => handleRunMonthlyPayroll()} />}

      {/* Thẻ tổng hợp quỹ lương */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 font-mono">
        <div className="tech-card rounded-2xl p-4 border-l-4 border-l-indigo-600">
          <div className="text-[10px] font-sans font-semibold uppercase text-slate-400 flex items-center justify-between">
            <span>Tổng quỹ lương Gross ({summary.totalEmployees} NV)</span>
            <TrendingUp className="w-3.5 h-3.5 text-indigo-600" />
          </div>
          <div className="text-lg font-bold text-slate-900 mt-1.5">
            {formatVnd(summary.totalGrossSalary)}
          </div>
        </div>

        <div className="tech-card rounded-2xl p-4 border-l-4 border-l-amber-500">
          <div className="text-[10px] font-sans font-semibold uppercase text-slate-400 flex items-center justify-between">
            <span>Tổng Bảo hiểm bắt buộc (10.5%)</span>
            <ShieldCheck className="w-3.5 h-3.5 text-amber-600" />
          </div>
          <div className="text-lg font-bold text-amber-700 mt-1.5">
            -{formatVnd(summary.totalInsurance)}
          </div>
        </div>

        <div className="tech-card rounded-2xl p-4 border-l-4 border-l-rose-500">
          <div className="text-[10px] font-sans font-semibold uppercase text-slate-400 flex items-center justify-between">
            <span>Tổng Thuế TNCN phải nộp</span>
            <Lock className="w-3.5 h-3.5 text-rose-600" />
          </div>
          <div className="text-lg font-bold text-rose-600 mt-1.5">
            -{formatVnd(summary.totalPersonalIncomeTax)}
          </div>
        </div>

        <div className="bg-slate-950 text-white rounded-2xl p-4 border border-slate-800 shadow-lg">
          <div className="text-[10px] font-sans font-semibold uppercase text-cyan-400 flex items-center justify-between">
            <span>Tổng chi trả Thực lĩnh (Net)</span>
            <Wallet className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div className="text-lg font-bold text-emerald-400 mt-1.5">
            {formatVnd(summary.totalNetSalary)}
          </div>
        </div>
      </div>

      {/* Master Financial Ledger Table */}
      <div className="tech-card rounded-2xl overflow-hidden border border-slate-200/90">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-950 text-slate-300 text-[10px] font-mono uppercase tracking-wider">
                <th className="py-3.5 px-4">NHÂN SỰ & PHÒNG BAN</th>
                <th className="py-3.5 px-3 text-center">CÔNG</th>
                <th className="py-3.5 px-3 text-right">LƯƠNG CB + PC</th>
                <th className="py-3.5 px-3 text-right">LƯƠNG OT</th>
                <th className="py-3.5 px-3 text-right">TỔNG GROSS</th>
                <th className="py-3.5 px-3 text-right">BH (10.5%)</th>
                <th className="py-3.5 px-3 text-right">GIẢM TRỪ GC</th>
                <th className="py-3.5 px-3 text-right">THUẾ TNCN</th>
                <th className="py-3.5 px-3 text-right text-emerald-400">THỰC LĨNH NET</th>
                <th className="py-3.5 px-4 text-right">PDF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 text-xs">
              {isLoading ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-400">
                    Đang tổng hợp bảng lương tháng {month}/{year}...
                  </td>
                </tr>
              ) : slips.length === 0 ? (
                <tr>
                  <td colSpan={10} className="py-12 text-center text-slate-500">
                    Chưa có dữ liệu bảng lương tháng {month}/{year}. Bấm &ldquo;CHẠY BẢNG LƯƠNG&rdquo; để tổng hợp.
                  </td>
                </tr>
              ) : (
                slips.map((slip) => (
                  <tr
                    key={slip.id}
                    className="hover:bg-indigo-50/30 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="font-bold text-slate-900">
                        {slip.user?.fullName || 'Nhân viên'}
                      </div>
                      <div className="text-[10px] text-slate-500 font-mono">
                        {slip.user?.employeeCode} • {vnDepartment(slip.user?.department)}
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-center font-mono text-[11px]">
                      <span className="px-2 py-0.5 rounded bg-slate-100 font-semibold">
                        {slip.workingDays}/{slip.standardWorkingDays}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono">
                      {formatVnd(Number(slip.baseSalary) + Number(slip.allowances))}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-indigo-600 font-semibold">
                      +{formatVnd(slip.overtimePay)}
                      <div className="text-[10px] text-slate-400 font-normal">
                        ({slip.overtimeHours}h OT)
                      </div>
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono font-bold text-slate-900">
                      {formatVnd(slip.grossSalary)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-amber-700">
                      -{formatVnd(slip.totalInsurance)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-slate-500">
                      {formatVnd(
                        Number(slip.personalDeduction) +
                          Number(slip.dependentDeduction),
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono text-rose-600 font-semibold">
                      -{formatVnd(slip.personalIncomeTax)}
                    </td>
                    <td className="py-3.5 px-3 text-right font-mono font-bold text-emerald-700 bg-emerald-50/40">
                      {formatVnd(slip.netSalary)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        disabled={downloadingUserId === slip.userId}
                        onClick={() => handleDownloadRowPdf(slip)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-indigo-600 text-white text-[10px] font-mono font-semibold transition-colors disabled:opacity-50"
                      >
                        <Download className="w-3 h-3 text-cyan-400" />
                        <span>PDF</span>
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
