'use client';

import React, { useEffect, useState } from 'react';
import { Users, Sparkles, Plus, ShieldCheck, X } from 'lucide-react';
import { v3Api } from '../../services/v3.service';

const fmtVnd = (n: number) => `${new Intl.NumberFormat('vi-VN').format(Math.round(n || 0))}đ`;

const TYPE_LABEL: Record<string, string> = {
  FULL_TIME: 'Chính thức',
  PART_TIME: 'Cố vấn / Part-time',
  INTERN: 'Thực tập sinh',
  THESIS_STUDENT: 'Khóa luận',
};

export default function MembersAndAiPage() {
  const [members, setMembers] = useState<any[]>([]);
  const [subscriptions, setSubscriptions] = useState<any[]>([]);
  const [filter, setFilter] = useState('ALL');
  const [newSeatName, setNewSeatName] = useState('');
  const [showAdd, setShowAdd] = useState(false);
  const [newMember, setNewMember] = useState({
    fullName: '',
    email: '',
    phone: '',
    memberType: 'FULL_TIME',
    department: 'Khối Kỹ thuật & AI',
    jobTitle: 'Kỹ sư AI',
    maxMenteeQuota: 4,
  });

  const loadAll = async () => {
    const [mList, sList] = await Promise.all([
      v3Api.listMembers(filter),
      v3Api.listSubscriptions(),
    ]);
    setMembers(mList);
    setSubscriptions(sList);
  };

  useEffect(() => {
    loadAll();
    const onRefresh = () => loadAll();
    window.addEventListener('mgai:data-updated', onRefresh);
    return () => window.removeEventListener('mgai:data-updated', onRefresh);
  }, [filter]);

  const handleAddMember = async (e: React.FormEvent) => {
    e.preventDefault();
    await v3Api.createMember(newMember);
    setShowAdd(false);
    setNewMember({
      fullName: '',
      email: '',
      phone: '',
      memberType: 'FULL_TIME',
      department: 'Khối Kỹ thuật & AI',
      jobTitle: 'Kỹ sư AI',
      maxMenteeQuota: 4,
    });
    loadAll();
  };

  const handleAddSeat = async (sub: any) => {
    if (!newSeatName.trim()) return;
    if (sub.assignedMemberNames.length >= sub.totalSeats) {
      alert(`Đã hết suất (${sub.totalSeats}/${sub.totalSeats})!`);
      return;
    }
    await v3Api.updateSubscription(sub.id, {
      assignedMemberNames: [...sub.assignedMemberNames, newSeatName.trim()],
    });
    setNewSeatName('');
    loadAll();
  };

  const handleRemoveSeat = async (sub: any, name: string) => {
    await v3Api.updateSubscription(sub.id, {
      assignedMemberNames: sub.assignedMemberNames.filter((n: string) => n !== name),
    });
    loadAll();
  };

  return (
    <div className="p-6 max-w-6xl mx-auto space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-[#13294B] flex items-center gap-2">
            <Users className="w-5 h-5 text-emerald-600" />
            Danh bạ Thành viên & Tài khoản AI Công ty
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Quản lý nhân sự chính thức, cố vấn khoa học, thực tập sinh/khóa luận và gói tài khoản AI đứng tên Mekong Green AI.
          </p>
        </div>
        <button
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold"
        >
          <Plus className="w-4 h-4" /> Thêm Thành viên
        </button>
      </div>

      {/* Filter pills */}
      <div className="flex flex-wrap gap-2">
        {[
          { k: 'ALL', l: 'Tất cả' },
          { k: 'FULL_TIME', l: 'Nhân sự chính thức' },
          { k: 'PART_TIME', l: 'Cố vấn / Part-time' },
          { k: 'INTERN', l: 'Thực tập sinh' },
          { k: 'THESIS_STUDENT', l: 'Khóa luận' },
        ].map((f) => (
          <button
            key={f.k}
            onClick={() => setFilter(f.k)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold border transition ${
              filter === f.k
                ? 'bg-[#13294B] text-white border-[#13294B]'
                : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
            }`}
          >
            {f.l}
          </button>
        ))}
      </div>

      {/* Members Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase text-[11px]">
              <tr>
                <th className="px-4 py-3">Mã / Họ tên</th>
                <th className="px-4 py-3">Chức danh & Bộ phận</th>
                <th className="px-4 py-3">Phân loại</th>
                <th className="px-4 py-3">Hình thức</th>
                <th className="px-4 py-3">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {members.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3">
                    <div className="font-bold text-slate-900">{m.fullName}</div>
                    <div className="text-[11px] text-slate-500">
                      {m.code} • {m.email}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-800">{m.jobTitle}</div>
                    <div className="text-[11px] text-slate-500">{m.department}</div>
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        m.memberType === 'FULL_TIME'
                          ? 'bg-slate-100 text-slate-700'
                          : m.memberType === 'INTERN'
                            ? 'bg-emerald-50 text-emerald-700'
                            : m.memberType === 'THESIS_STUDENT'
                              ? 'bg-sky-50 text-sky-700'
                              : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {TYPE_LABEL[m.memberType] || m.memberType}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-medium text-slate-700">{m.workMode}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                        m.status === 'ACTIVE'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-amber-50 text-amber-700'
                      }`}
                    >
                      {m.status === 'ACTIVE' ? 'Đang làm việc' : 'Đang nghỉ phép'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Company AI Subscriptions */}
      <div className="space-y-3">
        <h2 className="text-base font-bold text-[#13294B] flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-emerald-600" />
          Tài khoản AI & Phần mềm đứng tên Công ty
        </h2>

        {subscriptions.map((sub) => (
          <div
            key={sub.id}
            className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4"
          >
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <ShieldCheck className="w-3 h-3" /> CHỦ SỞ HỮU: {sub.ownerEntity}
                </span>
                <h3 className="text-base font-bold text-[#13294B] mt-1">{sub.name}</h3>
                <p className="text-xs text-slate-500">
                  Ngày gia hạn: {sub.renewalDate} • {sub.notes}
                </p>
              </div>
              <div className="text-right">
                <div className="text-lg font-bold text-emerald-700">
                  {fmtVnd(sub.monthlyCost)}/tháng
                </div>
                <div className="text-xs text-slate-600">
                  Đang cấp: <b>{sub.assignedMemberNames.length}/{sub.totalSeats}</b> nhân sự
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {sub.assignedMemberNames.map((name: string) => (
                <span
                  key={name}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 text-slate-800 text-xs font-medium"
                >
                  {name}
                  <button
                    onClick={() => handleRemoveSeat(sub, name)}
                    className="text-slate-400 hover:text-rose-600 font-bold"
                  >
                    ×
                  </button>
                </span>
              ))}
            </div>

            <div className="flex items-center gap-2 max-w-md pt-2 border-t border-slate-100">
              <input
                value={newSeatName}
                onChange={(e) => setNewSeatName(e.target.value)}
                placeholder="Nhập tên thành viên cần cấp thêm tài khoản AI..."
                className="flex-1 px-3 py-2 text-xs rounded-xl border border-slate-300"
              />
              <button
                onClick={() => handleAddSeat(sub)}
                className="px-4 py-2 rounded-xl bg-[#13294B] hover:bg-[#1B365D] text-white text-xs font-semibold"
              >
                Cấp suất AI
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Add Member Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4">
          <form
            onSubmit={handleAddMember}
            className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-2xl text-xs"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base text-[#13294B]">Thêm Thành viên mới</h3>
              <button type="button" onClick={() => setShowAdd(false)}>
                <X className="w-4 h-4 text-slate-500" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="font-semibold text-slate-600 block mb-1">Họ và tên *</label>
                <input
                  required
                  value={newMember.fullName}
                  onChange={(e) => setNewMember({ ...newMember, fullName: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-600 block mb-1">Email</label>
                  <input
                    value={newMember.email}
                    onChange={(e) => setNewMember({ ...newMember, email: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-600 block mb-1">Phân loại</label>
                  <select
                    value={newMember.memberType}
                    onChange={(e) => setNewMember({ ...newMember, memberType: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  >
                    <option value="FULL_TIME">Chính thức</option>
                    <option value="PART_TIME">Cố vấn / Part-time</option>
                    <option value="INTERN">Thực tập sinh</option>
                    <option value="THESIS_STUDENT">Khóa luận</option>
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-slate-600 block mb-1">Bộ phận</label>
                  <input
                    value={newMember.department}
                    onChange={(e) => setNewMember({ ...newMember, department: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
                <div>
                  <label className="font-semibold text-slate-600 block mb-1">Chức danh</label>
                  <input
                    value={newMember.jobTitle}
                    onChange={(e) => setNewMember({ ...newMember, jobTitle: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300"
                  />
                </div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="px-4 py-2 rounded-xl font-semibold text-slate-600 hover:bg-slate-100"
              >
                Hủy
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl font-semibold bg-emerald-600 text-white hover:bg-emerald-500"
              >
                Lưu thành viên
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
