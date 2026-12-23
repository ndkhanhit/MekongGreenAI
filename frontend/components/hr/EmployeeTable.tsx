'use client';

import React, { useState } from 'react';
import {
  Search,
  UserPlus,
  Building2,
  FileSignature,
  Edit3,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
} from 'lucide-react';
import { EmployeeRecord } from '../../services/hr.service';
import {
  vnRole,
  vnUserStatus,
  vnContractType,
  vnDepartment,
} from '../../lib/vn-labels';

export interface EmployeeTableProps {
  employees: EmployeeRecord[];
  page: number;
  totalPages: number;
  total: number;
  isLoading?: boolean;
  onPageChange: (nextPage: number) => void;
  onFilterChange: (filters: {
    search?: string;
    department?: string;
    role?: string;
    status?: string;
  }) => void;
  onEditEmployee?: (employee: EmployeeRecord) => void;
  onCreateNew?: () => void;
}

const DEPARTMENTS = [
  'Engineering',
  'Product & Design',
  'Human Resources',
  'Project Management Office',
  'Executive Board',
];

export const EmployeeTable: React.FC<EmployeeTableProps> = ({
  employees,
  page,
  totalPages,
  total,
  isLoading = false,
  onPageChange,
  onFilterChange,
  onEditEmployee,
  onCreateNew,
}) => {
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [role, setRole] = useState('');
  const [status, setStatus] = useState('');

  const handleApplyFilter = (
    nextSearch = search,
    nextDept = department,
    nextRole = role,
    nextStatus = status,
  ) => {
    onFilterChange({
      search: nextSearch || undefined,
      department: nextDept || undefined,
      role: nextRole || undefined,
      status: nextStatus || undefined,
    });
  };

  const formatCurrency = (amount?: number) => {
    if (amount === undefined || amount === null) return '—';
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      maximumFractionDigits: 0,
    }).format(Number(amount));
  };

  const getInitials = (name: string) =>
    (name || 'NV')
      .split(' ')
      .map((w) => w[0])
      .slice(-2)
      .join('')
      .toUpperCase();

  return (
    <div className="tech-card rounded-2xl overflow-hidden border border-slate-200/90">
      {/* Tiêu đề trang */}
      <div className="bg-tech-grid-dark text-white p-6 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[10px] font-mono uppercase tracking-[0.15em] text-cyan-400">
            UC-02 // DANH BẠ NHÂN SỰ & HỢP ĐỒNG
          </span>
          <h2 className="text-xl font-bold text-white mt-0.5">
            Quản trị Hồ sơ Nhân sự & Hợp đồng Lao động ({total})
          </h2>
          <p className="text-xs text-slate-400">
            Tự động phân bổ phòng ban theo chức danh, mã hóa lương AES-256 và quản lý vòng đời hợp đồng
          </p>
        </div>

        {onCreateNew && (
          <button
            type="button"
            onClick={onCreateNew}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs font-semibold uppercase tracking-wider text-slate-950 bg-gradient-to-r from-cyan-400 to-indigo-400 hover:from-cyan-300 hover:to-indigo-300 rounded-xl shadow-lg shadow-cyan-500/15 transition-all"
          >
            <UserPlus className="w-4 h-4" />
            <span>Thêm Nhân sự Mới</span>
          </button>
        )}
      </div>

      {/* Bộ lọc & Tìm kiếm */}
      <div className="p-4 bg-slate-50/80 border-b border-slate-200/80 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                handleApplyFilter(e.target.value, department, role, status);
              }}
              placeholder="Tìm kiếm theo họ tên, email, mã nhân viên..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div className="sm:col-span-3">
            <select
              value={department}
              onChange={(e) => {
                setDepartment(e.target.value);
                handleApplyFilter(search, e.target.value, role, status);
              }}
              className="w-full px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
            >
              <option value="">Tất cả phòng ban</option>
              {DEPARTMENTS.map((dept) => (
                <option key={dept} value={dept}>
                  {vnDepartment(dept)}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <select
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                handleApplyFilter(search, department, e.target.value, status);
              }}
              className="w-full px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
            >
              <option value="">Tất cả vai trò</option>
              <option value="ADMIN">Quản trị viên</option>
              <option value="HR">Nhân sự (HR)</option>
              <option value="MANAGER">Quản lý (PM)</option>
              <option value="EMPLOYEE">Nhân viên</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                handleApplyFilter(search, department, role, e.target.value);
              }}
              className="w-full px-3 py-2 text-xs font-medium bg-white border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="ACTIVE">Đang làm việc</option>
              <option value="ON_LEAVE">Nghỉ dài hạn</option>
              <option value="INACTIVE">Tạm ngưng</option>
              <option value="TERMINATED">Đã nghỉ việc</option>
            </select>
          </div>
        </div>

        {/* Lọc nhanh theo phòng ban */}
        <div className="flex items-center gap-1.5 overflow-x-auto pt-1">
          <span className="text-[10px] font-semibold uppercase text-slate-400 flex items-center gap-1 mr-1 whitespace-nowrap">
            <SlidersHorizontal className="w-3 h-3" /> Lọc nhanh:
          </span>
          <button
            type="button"
            onClick={() => {
              setDepartment('');
              handleApplyFilter(search, '', role, status);
            }}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
              department === ''
                ? 'bg-slate-900 text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
            }`}
          >
            Tất cả ({total})
          </button>
          {DEPARTMENTS.map((dept) => (
            <button
              key={dept}
              type="button"
              onClick={() => {
                setDepartment(dept);
                handleApplyFilter(search, dept, role, status);
              }}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium whitespace-nowrap transition-colors ${
                department === dept
                  ? 'bg-indigo-600 text-white font-semibold'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-100'
              }`}
            >
              {vnDepartment(dept)}
            </button>
          ))}
        </div>
      </div>

      {/* Bảng dữ liệu */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50/90 border-b border-slate-200 text-[10px] font-semibold text-slate-500 uppercase tracking-wider">
              <th className="py-3.5 px-4">Mã Nhân viên</th>
              <th className="py-3.5 px-4">Nhân sự & Email</th>
              <th className="py-3.5 px-4">Phòng ban & Chức danh</th>
              <th className="py-3.5 px-4">Vai trò</th>
              <th className="py-3.5 px-4">Hợp đồng & Lương cơ bản</th>
              <th className="py-3.5 px-4">Trạng thái</th>
              <th className="py-3.5 px-4 text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/70 text-xs">
            {isLoading ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-slate-400">
                  Đang tải danh sách hồ sơ nhân sự...
                </td>
              </tr>
            ) : employees.length === 0 ? (
              <tr>
                <td colSpan={7} className="py-12 text-center text-slate-500">
                  Không tìm thấy hồ sơ nhân sự phù hợp với bộ lọc.
                </td>
              </tr>
            ) : (
              employees.map((emp) => {
                const activeContract = emp.contracts?.[0];
                return (
                  <tr
                    key={emp.id}
                    className="hover:bg-indigo-50/30 transition-colors group"
                  >
                    <td className="py-3.5 px-4">
                      <span className="font-mono text-[11px] font-semibold px-2 py-1 rounded-md bg-slate-100 text-slate-800 border border-slate-200">
                        {emp.employeeCode}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-slate-800 to-indigo-900 text-white font-mono text-[11px] font-bold flex items-center justify-center shrink-0">
                          {getInitials(emp.fullName)}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-900 text-sm">
                            {emp.fullName}
                          </div>
                          <div className="text-[11px] font-mono text-slate-500">
                            {emp.email}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="inline-flex items-center gap-1.5 text-slate-900 font-semibold">
                        <Building2 className="w-3.5 h-3.5 text-indigo-600" />
                        <span>{vnDepartment(emp.department)}</span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        {emp.jobTitle || 'Nhân viên'}
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-[10px] font-semibold bg-slate-900 text-cyan-400">
                        {vnRole(emp.role)}
                      </span>
                    </td>

                    <td className="py-3.5 px-4">
                      {activeContract ? (
                        <div>
                          <div className="inline-flex items-center gap-1 text-[11px] text-slate-600">
                            <FileSignature className="w-3 h-3 text-indigo-500" />
                            <span>{vnContractType(activeContract.contractType)}</span>
                          </div>
                          <div className="text-xs font-mono font-bold text-emerald-700 mt-0.5">
                            {formatCurrency(activeContract.baseSalary)}
                          </div>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400">Chưa có hợp đồng</span>
                      )}
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold border ${
                          emp.status === 'ACTIVE'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : emp.status === 'ON_LEAVE'
                            ? 'bg-amber-50 text-amber-700 border-amber-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            emp.status === 'ACTIVE'
                              ? 'bg-emerald-500'
                              : emp.status === 'ON_LEAVE'
                              ? 'bg-amber-500'
                              : 'bg-rose-500'
                          }`}
                        />
                        {vnUserStatus(emp.status)}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      {onEditEmployee && (
                        <button
                          type="button"
                          onClick={() => onEditEmployee(emp)}
                          className="inline-flex items-center gap-1.5 text-slate-700 hover:text-indigo-600 font-semibold text-[11px] px-3 py-1.5 rounded-lg border border-slate-200 hover:border-indigo-300 bg-white shadow-sm transition-all"
                        >
                          <Edit3 className="w-3 h-3" />
                          <span>Chỉnh sửa</span>
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* Phân trang */}
      <div className="px-5 py-3.5 bg-slate-50/90 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
        <div>
          Trang <span className="font-mono font-bold text-slate-900">{page}</span> /{' '}
          <span className="font-mono font-bold text-slate-900">
            {Math.max(1, totalPages)}
          </span>{' '}
          • Tổng <span className="font-mono font-bold text-indigo-600">{total}</span> hồ sơ
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40 hover:bg-slate-100 font-medium"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Trước</span>
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => onPageChange(page + 1)}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white disabled:opacity-40 hover:bg-slate-100 font-medium"
          >
            <span>Tiếp</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
