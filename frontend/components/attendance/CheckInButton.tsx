'use client';

import React, { useState, useEffect } from 'react';
import {
  Wifi,
  MapPin,
  Fingerprint,
  CheckCircle2,
  Clock,
  ShieldAlert,
  Radio,
  ArrowRight,
} from 'lucide-react';
import { useGeolocation } from '../../hooks/useGeolocation';
import { vnAttendanceMethod, vnAttendanceStatus } from '../../lib/vn-labels';

export interface CheckInButtonProps {
  userId: string;
  initialCheckedIn?: boolean;
  initialCheckedOut?: boolean;
  onSuccess?: (result: {
    action: 'CHECK_IN' | 'CHECK_OUT';
    message: string;
    record: any;
  }) => void;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export const CheckInButton: React.FC<CheckInButtonProps> = ({
  userId,
  initialCheckedIn = false,
  initialCheckedOut = false,
  onSuccess,
}) => {
  const { coordinates, isLocating, error: geoError, requestLocation } = useGeolocation();
  const [hasCheckedIn, setHasCheckedIn] = useState(initialCheckedIn);
  const [hasCheckedOut, setHasCheckedOut] = useState(initialCheckedOut);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [lastRecord, setLastRecord] = useState<any>(null);
  const [wifiInfo, setWifiInfo] = useState<{
    detectedIp: string;
    isValid: boolean;
    routerName?: string;
  } | null>(null);

  useEffect(() => {
    if (!userId) return;
    fetch(`${API_BASE_URL}/attendance/today?userId=${encodeURIComponent(userId)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          setHasCheckedIn(Boolean(data.hasCheckedIn));
          setHasCheckedOut(Boolean(data.hasCheckedOut));
          setLastRecord(data.record || null);
        }
      })
      .catch(() => {});

    fetch(`${API_BASE_URL}/admin/wifi-config`, {
      headers: { 'x-user-id': userId },
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data) {
          setWifiInfo({
            detectedIp: data.detectedIp || '127.0.0.1',
            isValid: Boolean(data.isConnectedToCompanyWifi),
            routerName: data.matchedRouter?.routerName,
          });
        }
      })
      .catch(() => {});
  }, [userId]);

  const isBusy = isLocating || isSubmitting;

  const handlePress = async () => {
    setErrorMessage(null);
    setStatusMessage(null);
    setIsSubmitting(true);

    let lat: number | undefined = coordinates.latitude ?? undefined;
    let lng: number | undefined = coordinates.longitude ?? undefined;

    try {
      const freshCoords = await requestLocation();
      if (freshCoords.latitude !== null && freshCoords.longitude !== null) {
        lat = freshCoords.latitude;
        lng = freshCoords.longitude;
      }
    } catch {
      // Proceed with corporate WiFi CIDR verification fallback
    }

    try {
      const token =
        typeof window !== 'undefined'
          ? window.localStorage.getItem('hris_access_token')
          : null;

      const nextAction =
        hasCheckedIn && !hasCheckedOut ? 'CHECK_OUT' : 'CHECK_IN';

      const response = await fetch(`${API_BASE_URL}/attendance/check-in`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': userId,
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          userId,
          action: nextAction,
          latitude: lat,
          longitude: lng,
        }),
      });

      const body = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(body.message || `Lỗi chấm công (${response.status})`);
      }

      if (body.action === 'CHECK_IN') {
        setHasCheckedIn(true);
        setHasCheckedOut(false);
      } else if (body.action === 'CHECK_OUT') {
        setHasCheckedOut(true);
      }

      setLastRecord(body.record);
      setStatusMessage(body.message || 'Ghi nhận chấm công thành công!');
      if (onSuccess) {
        onSuccess(body);
      }
    } catch (err) {
      setErrorMessage((err as Error).message || 'Không thể thực hiện chấm công.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatTime = (iso?: string | null) => {
    if (!iso) return '--:--:--';
    return new Date(iso).toLocaleTimeString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
  };

  return (
    <div className="tech-card tech-card-hover rounded-2xl p-6 flex flex-col justify-between space-y-5">
      {/* Top Header */}
      <div className="space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-cyan-400 flex items-center justify-center border border-slate-800 shadow-sm">
              <Fingerprint className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-mono uppercase tracking-[0.15em] text-indigo-600 font-semibold">
                  UC-04 // CHẤM CÔNG THÔNG MINH
                </span>
              </div>
              <h3 className="text-base font-bold text-slate-900">
                Chấm công Tự động (WiFi / GPS)
              </h3>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
              hasCheckedOut
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : hasCheckedIn
                ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                : 'bg-amber-50 text-amber-700 border-amber-200'
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                hasCheckedOut
                  ? 'bg-emerald-500'
                  : hasCheckedIn
                  ? 'bg-indigo-500 animate-pulse'
                  : 'bg-amber-500'
              }`}
            />
            {hasCheckedOut
              ? 'Đã hoàn tất ca'
              : hasCheckedIn
              ? 'Đang trong ca làm'
              : 'Chưa chấm công'}
          </span>
        </div>

        {/* Mạng nội bộ & Định vị GPS */}
        <div className="grid grid-cols-2 gap-2.5">
          <div
            className={`p-3 rounded-xl border flex items-center gap-2.5 ${
              wifiInfo && !wifiInfo.isValid
                ? 'bg-rose-50/80 border-rose-200'
                : 'bg-slate-50/90 border-slate-200/80'
            }`}
          >
            <Wifi
              className={`w-4 h-4 shrink-0 ${
                wifiInfo && !wifiInfo.isValid ? 'text-rose-600' : 'text-emerald-600'
              }`}
            />
            <div className="min-w-0">
              <div className="text-[10px] uppercase text-slate-400">
                WIFI NỘI BỘ CÔNG TY
              </div>
              <div
                className={`text-xs font-mono font-semibold truncate ${
                  wifiInfo && !wifiInfo.isValid ? 'text-rose-700' : 'text-slate-800'
                }`}
                title={wifiInfo?.routerName || wifiInfo?.detectedIp}
              >
                {wifiInfo
                  ? wifiInfo.isValid
                    ? `${wifiInfo.detectedIp} • Hợp lệ`
                    : `${wifiInfo.detectedIp} • Chưa cấp phép`
                  : lastRecord?.checkInIp || 'Đang kiểm tra IP...'}
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-slate-50/90 border border-slate-200/80 flex items-center gap-2.5">
            <MapPin className="w-4 h-4 text-indigo-600 shrink-0" />
            <div className="min-w-0">
              <div className="text-[10px] uppercase text-slate-400">
                TỌA ĐỘ ĐỊNH VỊ GPS
              </div>
              <div className="text-xs font-mono font-semibold text-slate-800 truncate">
                {coordinates.latitude !== null && coordinates.longitude !== null
                  ? `${coordinates.latitude.toFixed(4)}, ${coordinates.longitude.toFixed(4)}`
                  : lastRecord?.method
                  ? vnAttendanceMethod(lastRecord.method)
                  : 'Sẵn sàng xác thực'}
              </div>
            </div>
          </div>
        </div>

        {/* Bảng giờ vào / giờ ra */}
        <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-slate-950 text-slate-100 border border-slate-800 font-mono">
          <div>
            <div className="text-[10px] text-slate-400 font-sans uppercase">GIỜ VÀO</div>
            <div className="text-xs font-semibold text-cyan-400 mt-0.5">
              {formatTime(lastRecord?.checkInTime)}
            </div>
          </div>
          <div className="border-x border-slate-800 px-3">
            <div className="text-[10px] text-slate-400 font-sans uppercase">GIỜ RA</div>
            <div className="text-xs font-semibold text-emerald-400 mt-0.5">
              {formatTime(lastRecord?.checkOutTime)}
            </div>
          </div>
          <div className="pl-1">
            <div className="text-[10px] text-slate-400 font-sans uppercase">TỔNG GIỜ</div>
            <div className="text-xs font-semibold text-white mt-0.5">
              {lastRecord?.workingHours ? `${lastRecord.workingHours} giờ` : '0.00 giờ'}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Action & Status Feedback */}
      <div className="space-y-3">
        <button
          type="button"
          onClick={handlePress}
          disabled={isBusy}
          className={`w-full py-3.5 px-5 rounded-xl font-semibold text-xs uppercase tracking-wider text-white shadow-md flex items-center justify-between transition-all disabled:opacity-60 ${
            hasCheckedIn && !hasCheckedOut
              ? 'bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700 shadow-amber-500/20'
              : 'bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 hover:from-indigo-600 hover:to-cyan-600 border border-slate-800 shadow-indigo-500/10'
          }`}
        >
          <span className="flex items-center gap-2.5">
            {isBusy ? (
              <Radio className="w-4 h-4 animate-spin text-cyan-300" />
            ) : (
              <Clock className="w-4 h-4 text-cyan-400" />
            )}
            <span>
              {isLocating
                ? 'Đang định vị tọa độ GPS...'
                : isSubmitting
                ? 'Đang xác thực & đồng bộ Redis...'
                : hasCheckedIn && !hasCheckedOut
                ? 'Xác nhận Check-out kết thúc ca'
                : hasCheckedOut
                ? 'Khởi tạo Check-in ca làm việc mới'
                : 'Bấm để Check-in bắt đầu ca'}
            </span>
          </span>
          <ArrowRight className="w-4 h-4 opacity-80" />
        </button>

        {geoError && !statusMessage && (
          <div className="flex items-center gap-2 text-[11px] text-slate-500 font-mono">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-500 shrink-0" />
            <span className="truncate">
              Fallback: Sử dụng xác thực dải IP WiFi nội bộ ({geoError})
            </span>
          </div>
        )}

        {statusMessage && (
          <div className="p-3 rounded-xl bg-emerald-50/90 border border-emerald-200 text-xs text-emerald-900 flex items-center justify-between">
            <span className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              {statusMessage}
            </span>
            {lastRecord && (
              <span className="text-[11px] px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-semibold">
                {vnAttendanceMethod(lastRecord.method)} • {vnAttendanceStatus(lastRecord.status)}
              </span>
            )}
          </div>
        )}

        {errorMessage && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
            {errorMessage}
          </div>
        )}
      </div>
    </div>
  );
};
