'use client';

import React, { useState, useEffect, useCallback } from 'react';
import {
  QrCode,
  RefreshCw,
  ShieldCheck,
  Wifi,
  Clock,
  Copy,
  Check,
  ExternalLink,
  Radio,
} from 'lucide-react';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

interface KioskQrResponse {
  qr_session_id: string;
  qr_token: string;
  qr_code_svg: string;
  issued_at: string;
  expires_at: string;
  ttl_seconds: number;
  office_name: string;
}

export const QrKioskDisplay: React.FC = () => {
  const [qrData, setQrData] = useState<KioskQrResponse | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number>(60);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [clockText, setClockText] = useState<string>('');
  const [dateText, setDateText] = useState<string>('');

  const fetchFreshQr = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const res = await fetch(`${API_BASE_URL}/attendance/qr-token`);
      if (res.ok) {
        const data: KioskQrResponse = await res.json();
        setQrData(data);
        setSecondsLeft(data.ttl_seconds || 60);
      }
    } finally {
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    fetchFreshQr();
  }, [fetchFreshQr]);

  useEffect(() => {
    const updateClock = () => {
      const now = new Date();
      setClockText(
        now.toLocaleTimeString('vi-VN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false,
        }),
      );
      setDateText(
        now.toLocaleDateString('vi-VN', {
          weekday: 'long',
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
        }),
      );
    };
    updateClock();
    const timer = setInterval(() => {
      updateClock();
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          fetchFreshQr();
          return 60;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [fetchFreshQr]);

  const handleCopyToken = async () => {
    if (!qrData?.qr_token) return;
    try {
      await navigator.clipboard.writeText(qrData.qr_token);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard error in restricted context
    }
  };

  const progressPct = Math.max(
    0,
    Math.min(100, (secondsLeft / (qrData?.ttl_seconds || 60)) * 100),
  );

  return (
    <div className="bg-tech-grid-dark text-white rounded-3xl border border-slate-800 shadow-2xl overflow-hidden">
      {/* Top Status Bar */}
      <div className="px-6 py-4 border-b border-slate-800/90 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-950/70">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-400 flex items-center justify-center shadow-lg shadow-cyan-500/20">
            <QrCode className="w-5 h-5 text-slate-950" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-cyan-400">
                UC-04.7 // CHẾ ĐỘ MÀN HÌNH KIOSK TV
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                <Radio className="w-2.5 h-2.5 animate-pulse" />
                TỰ ĐỘNG XOAY MÃ
              </span>
            </div>
            <h1 className="text-lg font-bold text-white">
              {qrData?.office_name || 'Văn phòng MekongGreenAI — Cổng Kiosk #01'}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-4 font-mono">
          <div className="text-right">
            <div className="text-2xl font-bold text-cyan-400 tracking-wider">
              {clockText || '--:--:--'}
            </div>
            <div className="text-[11px] text-slate-400 capitalize">{dateText}</div>
          </div>
        </div>
      </div>

      {/* Center QR Display */}
      <div className="p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* QR Code Canvas */}
        <div className="lg:col-span-6 flex flex-col items-center justify-center space-y-5">
          <div className="relative p-5 rounded-3xl bg-white shadow-2xl shadow-cyan-500/10 border-4 border-cyan-400/40">
            {qrData?.qr_code_svg ? (
              <div
                className="w-64 h-64 sm:w-72 sm:h-72 [&>svg]:w-full [&>svg]:h-full"
                dangerouslySetInnerHTML={{ __html: qrData.qr_code_svg }}
              />
            ) : (
              <div className="w-64 h-64 flex items-center justify-center text-slate-400 text-xs">
                Đang khởi tạo mã QR động...
              </div>
            )}
          </div>

          {/* Thanh đếm ngược */}
          <div className="w-full max-w-xs space-y-2 font-mono">
            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400 flex items-center gap-1.5 font-sans">
                <Clock className="w-3.5 h-3.5 text-cyan-400" />
                Tự động làm mới sau
              </span>
              <span
                className={`font-bold text-sm ${
                  secondsLeft <= 10 ? 'text-rose-400 animate-pulse' : 'text-cyan-400'
                }`}
              >
                {secondsLeft} giây
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
              <div
                style={{ width: `${progressPct}%` }}
                className={`h-full rounded-full transition-all duration-1000 ${
                  secondsLeft <= 10
                    ? 'bg-rose-500'
                    : 'bg-gradient-to-r from-indigo-500 to-cyan-400'
                }`}
              />
            </div>
          </div>
        </div>

        {/* Security Protocol & Controls */}
        <div className="lg:col-span-6 space-y-5">
          <div className="space-y-2">
            <h2 className="text-2xl font-bold tracking-tight text-white">
              Quét Mã QR Động để Check-in / Check-out
            </h2>
            <p className="text-xs text-slate-400 leading-relaxed">
              Mã QR được ký mật mã <strong className="text-cyan-400">HMAC-SHA256</strong> và tự động hủy sau mỗi <strong className="text-white">60 giây</strong> trên Redis nhằm ngăn chặn hoàn toàn hành vi chụp ảnh gửi chấm công hộ từ xa.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1">
              <div className="text-[10px] text-slate-400 flex items-center gap-1.5 uppercase">
                <Wifi className="w-3.5 h-3.5 text-emerald-400" />
                Lớp 2 // WiFi Công ty
              </div>
              <div className="font-semibold text-white">Bắt buộc IP Router Văn phòng</div>
            </div>
            <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 space-y-1">
              <div className="text-[10px] text-slate-400 flex items-center gap-1.5 uppercase">
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-400" />
                Lớp 4 // Khóa Thiết bị
              </div>
              <div className="font-semibold text-white">Chỉ điện thoại đã kích hoạt</div>
            </div>
          </div>

          {qrData && (
            <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800 font-mono text-[11px] space-y-1">
              <div className="text-slate-500 font-sans">MÃ PHIÊN QR HIỆN TẠI</div>
              <div className="text-cyan-300 truncate">{qrData.qr_session_id}</div>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={fetchFreshQr}
              disabled={isRefreshing}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-semibold text-white transition-colors"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-cyan-400 ${
                  isRefreshing ? 'animate-spin' : ''
                }`}
              />
              <span>Làm mới QR ngay</span>
            </button>

            <button
              type="button"
              onClick={handleCopyToken}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 transition-colors"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-slate-400" />
              )}
              <span>{copied ? 'Đã sao chép mã QR' : 'Sao chép mã QR'}</span>
            </button>

            <a
              href="/attendance"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-indigo-400 hover:from-cyan-300 hover:to-indigo-300 text-slate-950 text-xs font-bold transition-all"
            >
              <span>Mở máy quét QR</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
