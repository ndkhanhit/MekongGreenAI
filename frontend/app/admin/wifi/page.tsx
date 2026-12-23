'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  Wifi,
  Plus,
  Pencil,
  Trash2,
  ShieldCheck,
  Power,
  AlertTriangle,
  CheckCircle2,
  Globe,
  Save,
  X,
  Radio,
} from 'lucide-react';
import { DEMO_IDENTITIES } from '../../../components/layout/AppShell';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

interface WifiRouterRow {
  id: string;
  routerName: string;
  publicIp: string;
  officeLocation: string;
  isActive: boolean;
  updatedAt: string;
  updatedByAdmin?: {
    employeeCode: string;
    fullName: string;
  } | null;
}

export default function AdminWifiConfigPage() {
  const formRef = useRef<HTMLFormElement | null>(null);
  const [activeUserId, setActiveUserId] = useState<string>(DEMO_IDENTITIES[0].id);
  const [routers, setRouters] = useState<WifiRouterRow[]>([]);
  const [detectedIp, setDetectedIp] = useState<string>('127.0.0.1');
  const [localLanIps, setLocalLanIps] = useState<string[]>([]);
  const [matchedRouterId, setMatchedRouterId] = useState<string | null>(null);
  const [matchedRouter, setMatchedRouter] = useState<{
    id: string;
    routerName: string;
    publicIp: string;
    officeLocation: string;
  } | null>(null);

  // Add / Edit form state
  const [editingRouterId, setEditingRouterId] = useState<string | null>(null);
  const [routerName, setRouterName] = useState('');
  const [publicIp, setPublicIp] = useState('');
  const [officeLocation, setOfficeLocation] = useState('MekongGreenAI HQ - Tầng 5');
  const [isActive, setIsActive] = useState(true);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadWifiConfigs = useCallback(async (uid: string) => {
    try {
      const res = await fetch(`${API_BASE_URL}/admin/wifi-config`, {
        headers: { 'x-user-id': uid },
      });
      if (res.ok) {
        const body = await res.json();
        setRouters(body.data || []);
        if (body.detectedIp) setDetectedIp(body.detectedIp);
        setLocalLanIps(Array.isArray(body.localLanIps) ? body.localLanIps : []);
        setMatchedRouterId(body.matchedRouterId || null);
        setMatchedRouter(body.matchedRouter || null);
      }
    } catch {
      // Ignore transient errors
    }
  }, []);

  useEffect(() => {
    const saved =
      window.localStorage.getItem('hris_active_user_id') || DEMO_IDENTITIES[0].id;
    setActiveUserId(saved);
    loadWifiConfigs(saved);

    const onUserChanged = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.userId) {
        setActiveUserId(detail.userId);
        loadWifiConfigs(detail.userId);
      }
    };
    window.addEventListener('hris:user-changed', onUserChanged);
    return () => window.removeEventListener('hris:user-changed', onUserChanged);
  }, [loadWifiConfigs]);

  const resetForm = () => {
    setEditingRouterId(null);
    setRouterName('');
    setPublicIp('');
    setOfficeLocation('MekongGreenAI HQ - Tầng 5');
    setIsActive(true);
  };

  const handleStartEdit = (router: WifiRouterRow) => {
    setMessage(null);
    setErrorMsg(null);
    setEditingRouterId(router.id);
    setRouterName(router.routerName);
    setPublicIp(router.publicIp);
    setOfficeLocation(router.officeLocation || '');
    setIsActive(router.isActive);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleEditConnectedRouter = () => {
    if (!matchedRouterId) return;
    const found = routers.find((r) => r.id === matchedRouterId);
    if (found) {
      handleStartEdit(found);
    }
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);
    setErrorMsg(null);
    setIsSubmitting(true);

    try {
      const isEditing = Boolean(editingRouterId);
      const url = isEditing
        ? `${API_BASE_URL}/admin/wifi-config/${editingRouterId}`
        : `${API_BASE_URL}/admin/wifi-config`;
      const method = isEditing ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': activeUserId,
        },
        body: JSON.stringify({
          router_name: routerName.trim(),
          public_ip: publicIp.trim(),
          office_location: officeLocation.trim(),
          is_active: isActive,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(body.message || `HTTP ${res.status}`);
      }

      if (isEditing) {
        setMessage(
          `Đã cập nhật cấu hình Router WiFi "${body.routerName}" sang địa chỉ IP ${body.publicIp}.`,
        );
      } else {
        setMessage(
          `Đã thêm Router WiFi "${body.routerName}" (${body.publicIp}) vào Whitelist.`,
        );
      }
      resetForm();
      await loadWifiConfigs(activeUserId);
    } catch (err) {
      setErrorMsg((err as Error).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleActive = async (router: WifiRouterRow) => {
    setMessage(null);
    setErrorMsg(null);
    const res = await fetch(`${API_BASE_URL}/admin/wifi-config/${router.id}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': activeUserId,
      },
      body: JSON.stringify({ is_active: !router.isActive }),
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setErrorMsg(body.message || 'Không đủ quyền thay đổi cấu hình WiFi.');
      return;
    }
    setMessage(
      `Đã ${router.isActive ? 'tắt' : 'bật'} Router "${router.routerName}" (${router.publicIp}).`,
    );
    await loadWifiConfigs(activeUserId);
  };

  const handleDelete = async (router: WifiRouterRow) => {
    setMessage(null);
    setErrorMsg(null);
    const res = await fetch(`${API_BASE_URL}/admin/wifi-config/${router.id}`, {
      method: 'DELETE',
      headers: { 'x-user-id': activeUserId },
    });
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setErrorMsg(body.message || 'Chỉ Quản trị viên (ADMIN) mới có quyền xóa Router WiFi.');
      return;
    }
    if (editingRouterId === router.id) {
      resetForm();
    }
    setMessage(`Đã xóa Router "${router.routerName}" khỏi Whitelist.`);
    await loadWifiConfigs(activeUserId);
  };

  return (
    <main className="max-w-7xl mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="bg-tech-grid-dark text-white rounded-2xl p-6 border border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xl">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.15em] text-cyan-400">
            UC-04.6 & UC-04.9 // CẤU HÌNH MẠNG WIFI CÔNG TY
          </span>
          <h1 className="text-2xl font-bold text-white mt-0.5">
            Cấu hình Địa chỉ IP Router WiFi Văn phòng
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Hệ thống tự động đối chiếu IP thực của thiết bị với danh sách Router WiFi công ty để chặn chấm công qua 4G/5G từ xa
          </p>
        </div>

        <div className="px-4 py-3 rounded-xl bg-slate-900/90 border border-slate-800 text-xs flex flex-col sm:flex-row sm:items-center gap-3">
          <div className="flex items-center gap-3">
            <Globe className="w-5 h-5 text-cyan-400 shrink-0" />
            <div>
              <div className="text-[10px] text-slate-400 uppercase tracking-wider">
                ĐỊA CHỈ IP ĐANG KẾT NỐI
              </div>
              <div className="text-sm font-mono font-bold text-emerald-400 flex items-center gap-2">
                <span>{detectedIp}</span>
                {matchedRouter ? (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-sans font-semibold">
                    Đã khớp Router
                  </span>
                ) : (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-300 border border-rose-500/40 font-sans font-semibold">
                    Chưa trong Whitelist
                  </span>
                )}
              </div>
              {matchedRouter && (
                <div className="text-[11px] text-slate-300 mt-0.5">
                  Router: <strong className="text-white">{matchedRouter.routerName}</strong> ({matchedRouter.publicIp})
                </div>
              )}
            </div>
          </div>

          {matchedRouter ? (
            <button
              type="button"
              onClick={handleEditConnectedRouter}
              className="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors"
            >
              <Pencil className="w-3.5 h-3.5" />
              Sửa IP Router này
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                resetForm();
                setPublicIp(detectedIp);
                setRouterName(`Router Văn phòng (${detectedIp})`);
                formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
              }}
              className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-semibold inline-flex items-center gap-1.5 shrink-0 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              Thêm IP này ngay
            </button>
          )}
        </div>
      </div>

      {message && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex items-center gap-2 font-medium">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2 font-medium">
          <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Add / Edit Router Form */}
      <form
        ref={formRef}
        onSubmit={handleSubmitForm}
        className={`tech-card rounded-2xl p-6 space-y-4 border transition-colors ${
          editingRouterId
            ? 'border-indigo-400 ring-2 ring-indigo-100 bg-indigo-50/20'
            : 'border-slate-200/90'
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            {editingRouterId ? (
              <>
                <Pencil className="w-4 h-4 text-indigo-600" />
                <span>Chỉnh sửa Cấu hình IP Router WiFi</span>
                {editingRouterId === matchedRouterId && (
                  <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-semibold">
                    Router đang kết nối
                  </span>
                )}
              </>
            ) : (
              <>
                <Plus className="w-4 h-4 text-indigo-600" />
                <span>Thêm Public IP tĩnh / Dải CIDR của Router WiFi Công ty</span>
              </>
            )}
          </h3>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setPublicIp(detectedIp)}
              className="text-[11px] font-mono text-indigo-600 hover:underline font-semibold"
            >
              + Điền IP kết nối ({detectedIp})
            </button>
            {localLanIps.map((lanIp) => {
              const subnet = `${lanIp.split('.').slice(0, 3).join('.')}.0/24`;
              return (
                <React.Fragment key={lanIp}>
                  <button
                    type="button"
                    onClick={() => setPublicIp(lanIp)}
                    className="text-[11px] font-mono text-cyan-700 hover:underline font-semibold"
                  >
                    + IP LAN ({lanIp})
                  </button>
                  <button
                    type="button"
                    onClick={() => setPublicIp(subnet)}
                    className="text-[11px] font-mono text-slate-600 hover:underline font-semibold"
                  >
                    + Dải ({subnet})
                  </button>
                </React.Fragment>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">
              Tên Router / Chi nhánh *
            </label>
            <input
              type="text"
              required
              value={routerName}
              onChange={(e) => setRouterName(e.target.value)}
              placeholder="VD: HQ Tầng 5 - FPT Fiber"
              className="w-full px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">
              Public IP tĩnh hoặc CIDR *
            </label>
            <input
              type="text"
              required
              value={publicIp}
              onChange={(e) => setPublicIp(e.target.value)}
              placeholder="VD: 118.69.120.55 hoặc 192.168.10.0/24"
              className="w-full px-3.5 py-2 text-xs font-mono bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-mono uppercase text-slate-500 mb-1">
              Vị trí Văn phòng
            </label>
            <input
              type="text"
              value={officeLocation}
              onChange={(e) => setOfficeLocation(e.target.value)}
              placeholder="VD: Trụ sở chính - Quận 1, TP.HCM"
              className="w-full px-3.5 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <label className="inline-flex items-center gap-2 text-xs text-slate-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
            <span>Kích hoạt áp dụng kiểm tra chấm công ngay</span>
          </label>

          <div className="flex items-center gap-2">
            {editingRouterId && (
              <button
                type="button"
                onClick={resetForm}
                className="px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5"
              >
                <X className="w-3.5 h-3.5" />
                Hủy sửa
              </button>
            )}
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-mono font-bold uppercase tracking-wider disabled:opacity-50 inline-flex items-center gap-1.5"
            >
              {editingRouterId ? (
                <>
                  <Save className="w-3.5 h-3.5" />
                  {isSubmitting ? 'ĐANG CẬP NHẬT...' : 'LƯU THAY ĐỔI ROUTER'}
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  {isSubmitting ? 'ĐANG LƯU...' : 'LƯU ROUTER VÀO WHITELIST'}
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Router Whitelist Table */}
      <div className="tech-card rounded-2xl overflow-hidden border border-slate-200/90">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-950 text-slate-300 text-[10px] font-semibold uppercase tracking-wider">
                <th className="py-3.5 px-4">Tên Router / Điểm phát</th>
                <th className="py-3.5 px-4">Địa chỉ IP Tĩnh / Dải mạng</th>
                <th className="py-3.5 px-4">Vị trí Văn phòng</th>
                <th className="py-3.5 px-4">Trạng thái</th>
                <th className="py-3.5 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/80 text-xs">
              {routers.map((r) => {
                const isConnectedRow = r.id === matchedRouterId;
                const isEditingRow = r.id === editingRouterId;
                return (
                  <tr
                    key={r.id}
                    className={`transition-colors ${
                      isEditingRow
                        ? 'bg-indigo-50/80'
                        : isConnectedRow
                        ? 'bg-emerald-50/40 hover:bg-emerald-50/70'
                        : 'hover:bg-slate-50/70'
                    }`}
                  >
                    <td className="py-3.5 px-4 font-semibold text-slate-900">
                      <div className="flex flex-wrap items-center gap-2">
                        <Wifi
                          className={`w-4 h-4 shrink-0 ${
                            r.isActive ? 'text-emerald-600' : 'text-slate-400'
                          }`}
                        />
                        <span>{r.routerName}</span>
                        {isConnectedRow && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-semibold">
                            <Radio className="w-3 h-3 animate-pulse" />
                            Đang kết nối
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-indigo-700">
                      {r.publicIp}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{r.officeLocation}</td>
                    <td className="py-3.5 px-4 font-mono">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border ${
                          r.isActive
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-slate-100 text-slate-500 border-slate-200'
                        }`}
                      >
                        <ShieldCheck className="w-3 h-3" />
                        {r.isActive ? 'Đang bật' : 'Đang tắt'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap space-x-1.5">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(r)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-[11px] font-mono font-semibold text-indigo-700"
                      >
                        <Pencil className="w-3 h-3" />
                        SỬA
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(r)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-[11px] font-mono font-semibold text-slate-700"
                      >
                        <Power className="w-3 h-3" />
                        {r.isActive ? 'TẮT' : 'BẬT'}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(r)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-200 bg-rose-50 hover:bg-rose-100 text-[11px] font-mono font-semibold text-rose-700"
                      >
                        <Trash2 className="w-3 h-3" />
                        XÓA
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </main>
  );
}
