'use client';

import React, { useState } from 'react';
import {
  Lock,
  Download,
  ShieldCheck,
  Wallet,
  TrendingUp,
  CheckCircle2,
  AlertCircle,
  FileSpreadsheet,
} from 'lucide-react';
import { DownloadService } from '../../services/download.service';

export interface MyPayslipSummaryData {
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
  pdfPasswordHint?: string;
}

export interface MyPayslipCardProps {
  payslip: MyPayslipSummaryData;
}

export const MyPayslipCard: React.FC<MyPayslipCardProps> = ({ payslip }) => {
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadNote, setDownloadNote] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const formatVnd = (val: number) =>
    new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0,
    }).format(Number(val || 0));

  const handleDownloadPdf = async () => {
    setIsDownloading(true);
    setDownloadNote(null);
    setErrorMessage(null);

    try {
      const result = await DownloadService.downloadEncryptedPayslipPdf({
        userId: payslip.userId,
        month: payslip.month,
        year: payslip.year,
      });
      setDownloadNote(
        `Đã tải xuống ${result.filename} thành công! Mật khẩu giải mã PDF: ${result.passwordHint}`,
      );
    } catch (err) {
      setErrorMessage(
        (err as Error).message || 'Không thể tải xuống phiếu lương PDF.',
      );
    } finally {
      setIsDownloading(false);
    }
  };

  const gross = Math.max(1, Number(payslip.grossSalary || 1));
  const netPercent = Math.round((Number(payslip.netSalary || 0) / gross) * 100);
  const insPercent = Math.round((Number(payslip.totalInsurance || 0) / gross) * 100);
  const taxPercent = Math.max(0, 100 - netPercent - insPercent);

  return (
    <div className="tech-card rounded-2xl overflow-hidden border border-slate-200/90">
      {/* Top Dark Obsidian Financial Header */}
      <div className="bg-tech-grid-dark text-white p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5 border-b border-slate-800">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase tracking-wider bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              <ShieldCheck className="w-3 h-3 text-cyan-400" />
              UC-08 // PHIẾU LƯƠNG CÁ NHÂN BẢO MẬT
            </span>
            <span className="text-[11px] font-mono text-slate-400">
              KỲ LƯƠNG {String(payslip.month).padStart(2, '0')}/{payslip.year}
            </span>
          </div>
          <h3 className="text-xl font-bold tracking-tight text-white">
            Phiếu lương Cá nhân — Kỳ lương Tháng {payslip.month}/{payslip.year}
          </h3>
          <p className="text-xs text-slate-400">
            Ngày công thực tế:{' '}
            <strong className="font-mono text-cyan-400">{payslip.workingDays}</strong> /{' '}
            {payslip.standardWorkingDays} ngày chuẩn • Mật khẩu mở PDF:{' '}
            <strong className="text-emerald-400">
              {payslip.pdfPasswordHint || 'Số CCCD hoặc Ngày sinh (DDMMYYYY)'}
            </strong>
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="px-4 py-2.5 rounded-xl bg-slate-900/90 border border-slate-800 text-right font-mono">
            <div className="text-[10px] text-slate-400 font-sans uppercase">
              LƯƠNG THỰC LĨNH (NET)
            </div>
            <div className="text-2xl font-bold text-emerald-400">
              {formatVnd(payslip.netSalary)}
            </div>
          </div>

          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={isDownloading}
            className="inline-flex items-center justify-center gap-2.5 px-5 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-950 bg-gradient-to-r from-cyan-400 to-emerald-400 hover:from-cyan-300 hover:to-emerald-300 disabled:opacity-50 rounded-xl shadow-lg shadow-cyan-500/15 transition-all"
          >
            <Lock className="w-4 h-4" />
            <span>
              {isDownloading
                ? 'Đang mã hóa file PDF...'
                : 'Tải Phiếu lương PDF (Mã hóa)'}
            </span>
            <Download className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Biểu đồ thanh phân bổ lương */}
      <div className="px-6 py-4 bg-slate-50/80 border-b border-slate-200/80 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
          <span className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
              Thực lĩnh ({netPercent}%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-amber-500" />
              Bảo hiểm 10.5% ({insPercent}%)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
              Thuế TNCN ({taxPercent}%)
            </span>
          </span>
          <span className="font-mono font-semibold text-slate-900">
            Tổng Gross: {formatVnd(payslip.grossSalary)}
          </span>
        </div>

        <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden flex">
          <div
            style={{ width: `${netPercent}%` }}
            className="h-full bg-emerald-500 transition-all duration-500"
          />
          <div
            style={{ width: `${insPercent}%` }}
            className="h-full bg-amber-500 transition-all duration-500"
          />
          <div
            style={{ width: `${taxPercent}%` }}
            className="h-full bg-rose-500 transition-all duration-500"
          />
        </div>
      </div>

      {/* Ledger Breakdown Grid */}
      <div className="p-6 grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Earnings Column */}
        <div className="p-5 rounded-2xl bg-slate-50/70 border border-slate-200/80 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5">
            <span className="text-xs font-mono uppercase tracking-wider font-bold text-slate-700 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-indigo-600" />
              01 // CÁC KHOẢN THU NHẬP (GROSS)
            </span>
            <span className="text-[11px] font-mono text-slate-400">VND</span>
          </div>

          <div className="space-y-2.5 text-xs font-mono">
            <div className="flex justify-between items-center py-1">
              <span className="text-slate-600 font-sans">Lương cơ bản theo hợp đồng</span>
              <span className="font-semibold text-slate-900">
                {formatVnd(payslip.baseSalary)}
              </span>
            </div>
            <div className="flex justify-between items-center py-1">
              <span className="text-slate-600 font-sans">Phụ cấp định kỳ & trách nhiệm</span>
              <span className="font-semibold text-slate-900">
                {formatVnd(payslip.allowances)}
              </span>
            </div>
            <div className="flex justify-between items-center py-1">
              <span className="text-slate-600 font-sans">
                Lương làm thêm giờ ({payslip.overtimeHours}h OT)
              </span>
              <span className="font-semibold text-indigo-600">
                +{formatVnd(payslip.overtimePay)}
              </span>
            </div>

            <div className="pt-3 border-t border-slate-200 flex justify-between items-center text-sm font-bold text-slate-950">
              <span className="font-sans">Tổng thu nhập Gross</span>
              <span>{formatVnd(payslip.grossSalary)}</span>
            </div>
          </div>
        </div>

        {/* Deductions Column */}
        <div className="p-5 rounded-2xl bg-slate-50/70 border border-slate-200/80 space-y-3">
          <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5">
            <span className="text-xs font-mono uppercase tracking-wider font-bold text-slate-700 flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-rose-600" />
              02 // KHẤU TRỪ BẢO HIỂM & THUẾ TNCN
            </span>
            <span className="text-[11px] font-mono text-slate-400">VND</span>
          </div>

          <div className="space-y-2.5 text-xs font-mono">
            <div className="flex justify-between items-center py-1">
              <span className="text-slate-600 font-sans">
                BHXH (8%) + BHYT (1.5%) + BHTN (1%)
              </span>
              <span className="font-semibold text-amber-700">
                -{formatVnd(payslip.totalInsurance)}
              </span>
            </div>
            <div className="flex justify-between items-center py-1">
              <span className="text-slate-600 font-sans">
                Tổng giảm trừ gia cảnh (Bản thân & NPT)
              </span>
              <span className="text-slate-700">
                {formatVnd(
                  Number(payslip.personalDeduction) +
                    Number(payslip.dependentDeduction),
                )}
              </span>
            </div>
            <div className="flex justify-between items-center py-1">
              <span className="text-slate-600 font-sans">Thu nhập tính thuế TNCN</span>
              <span className="text-slate-700">
                {formatVnd(payslip.taxableIncome)}
              </span>
            </div>

            <div className="pt-3 border-t border-slate-200 flex justify-between items-center text-sm font-bold text-rose-600">
              <span className="font-sans">Thuế TNCN lũy tiến (PIT)</span>
              <span>-{formatVnd(payslip.personalIncomeTax)}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Feedback Banner */}
      {(downloadNote || errorMessage) && (
        <div className="px-6 pb-6">
          {downloadNote && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{downloadNote}</span>
            </div>
          )}
          {errorMessage && (
            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2 font-medium">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
