'use client';

import React, { useEffect, useState, useCallback } from 'react';
import { UserCheck, Network } from 'lucide-react';
import { UserProfile, UserProfileData } from '../../components/profile/UserProfile';
import { OrgChartViewer } from '../../components/org/OrgChartViewer';
import { DEMO_IDENTITIES } from '../../components/layout/AppShell';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export default function SelfServiceProfilePage() {
  const [profile, setProfile] = useState<UserProfileData | null>(null);
  const [orgGraph, setOrgGraph] = useState<{ nodes: any[]; edges: any[] }>({
    nodes: [],
    edges: [],
  });
  const [activeTab, setActiveTab] = useState<'PROFILE' | 'ORG_CHART'>('PROFILE');

  const fetchProfileAndOrg = useCallback((uid?: string) => {
    const storedToken =
      typeof window !== 'undefined'
        ? window.localStorage.getItem('hris_access_token')
        : null;
    const headers: HeadersInit = storedToken
      ? { Authorization: `Bearer ${storedToken}` }
      : {};

    const userIdParam = uid ? `?userId=${encodeURIComponent(uid)}` : '';

    Promise.all([
      fetch(`${API_BASE_URL}/users/me${userIdParam}`, { headers }).then((r) =>
        r.ok ? r.json() : null,
      ),
      fetch(`${API_BASE_URL}/users/org-chart`, { headers }).then((r) =>
        r.ok ? r.json() : { nodes: [], edges: [] },
      ),
    ])
      .then(([profileRes, orgRes]) => {
        if (profileRes) setProfile(profileRes);
        if (orgRes)
          setOrgGraph({ nodes: orgRes.nodes || [], edges: orgRes.edges || [] });
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('token');
    if (token) {
      window.localStorage.setItem('hris_access_token', token);
    }

    const activeId =
      window.localStorage.getItem('hris_active_user_id') || DEMO_IDENTITIES[0].id;
    fetchProfileAndOrg(activeId);

    const onUserChanged = (e: Event) => {
      const detail = (e as CustomEvent).detail;
      if (detail?.userId) {
        fetchProfileAndOrg(detail.userId);
      }
    };
    window.addEventListener('hris:user-changed', onUserChanged);
    return () => window.removeEventListener('hris:user-changed', onUserChanged);
  }, [fetchProfileAndOrg]);

  return (
    <main className="max-w-7xl mx-auto p-6 space-y-6">
      <div className="tech-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.15em] text-indigo-600 font-semibold">
            UC-03 // CỔNG THÔNG TIN CÁ NHÂN & SƠ ĐỒ TỔ CHỨC
          </span>
          <h1 className="text-xl font-bold text-slate-900">
            Hồ sơ Định danh Cá nhân & Sơ đồ Tổ chức
          </h1>
        </div>

        <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200">
          <button
            type="button"
            onClick={() => setActiveTab('PROFILE')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
              activeTab === 'PROFILE'
                ? 'bg-slate-950 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <UserCheck className="w-3.5 h-3.5 text-cyan-400" />
            <span>Hồ sơ & Thiết bị IT</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('ORG_CHART')}
            className={`inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all ${
              activeTab === 'ORG_CHART'
                ? 'bg-slate-950 text-white shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Network className="w-3.5 h-3.5 text-indigo-400" />
            <span>Sơ đồ Tổ chức</span>
          </button>
        </div>
      </div>

      {activeTab === 'PROFILE' ? (
        profile ? (
          <UserProfile profile={profile} />
        ) : (
          <div className="p-12 tech-card rounded-2xl text-center text-xs text-slate-400">
            Đang tải thông tin hồ sơ nhân sự...
          </div>
        )
      ) : (
        <OrgChartViewer nodes={orgGraph.nodes} edges={orgGraph.edges} />
      )}
    </main>
  );
}
