'use client';

import React, { useState, useEffect } from 'react';
import {
  CreateOrUpdateEmployeePayload,
  EmployeeRecord,
  ContractRecord,
} from '../../services/hr.service';

export interface EmployeeFormProps {
  initialData?: EmployeeRecord | null;
  onSubmit: (payload: CreateOrUpdateEmployeePayload) => Promise<void>;
  onCancel?: () => void;
  isSubmitting?: boolean;
}

export const EmployeeForm: React.FC<EmployeeFormProps> = ({
  initialData,
  onSubmit,
  onCancel,
  isSubmitting = false,
}) => {
  const existingContract: ContractRecord | undefined = initialData?.contracts?.[0];

  const [fullName, setFullName] = useState(initialData?.fullName || '');
  const [email, setEmail] = useState(initialData?.email || '');
  const [phone, setPhone] = useState(initialData?.phone || '');
  const [dateOfBirth, setDateOfBirth] = useState(
    initialData?.dateOfBirth ? initialData.dateOfBirth.slice(0, 10) : '',
  );
  const [nationalId, setNationalId] = useState(initialData?.nationalId || '');
  const [role, setRole] = useState<'ADMIN' | 'HR' | 'MANAGER' | 'EMPLOYEE'>(
    initialData?.role || 'EMPLOYEE',
  );
  const [department, setDepartment] = useState(initialData?.department || '');
  const [jobTitle, setJobTitle] = useState(initialData?.jobTitle || 'Software Engineer');
  const [dependentsCount, setDependentsCount] = useState(initialData?.dependentsCount ?? 0);
  const [annualLeaveQuota, setAnnualLeaveQuota] = useState(
    initialData?.annualLeaveQuota ?? 12,
  );

  // Contract fields
  const [contractType, setContractType] = useState<ContractRecord['contractType']>(
    existingContract?.contractType || 'FIXED_TERM_1Y',
  );
  const [baseSalary, setBaseSalary] = useState<number>(
    existingContract?.baseSalary ? Number(existingContract.baseSalary) : 25000000,
  );
  const [allowances, setAllowances] = useState<number>(
    existingContract?.allowances ? Number(existingContract.allowances) : 2000000,
  );
  const [probationRate, setProbationRate] = useState<number>(
    existingContract?.probationRate ? Number(existingContract.probationRate) : 100,
  );
  const [startDate, setStartDate] = useState<string>(
    existingContract?.startDate
      ? existingContract.startDate.slice(0, 10)
      : new Date().toISOString().slice(0, 10),
  );
  const [endDate, setEndDate] = useState<string>(
    existingContract?.endDate ? existingContract.endDate.slice(0, 10) : '',
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (initialData) {
      setFullName(initialData.fullName);
      setEmail(initialData.email);
      setPhone(initialData.phone || '');
      setDateOfBirth(initialData.dateOfBirth ? initialData.dateOfBirth.slice(0, 10) : '');
      setNationalId(initialData.nationalId || '');
      setRole(initialData.role);
      setDepartment(initialData.department || '');
      setJobTitle(initialData.jobTitle || '');
      setDependentsCount(initialData.dependentsCount ?? 0);
      setAnnualLeaveQuota(initialData.annualLeaveQuota ?? 12);
    }
  }, [initialData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!fullName.trim() || !email.trim()) {
      setErrorMessage('Vui lòng nhập đầy đủ Họ tên và Email công việc.');
      return;
    }

    try {
      await onSubmit({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim() || undefined,
        dateOfBirth: dateOfBirth || undefined,
        nationalId: nationalId.trim() || undefined,
        role,
        department: department.trim() || undefined,
        jobTitle: jobTitle.trim() || undefined,
        dependentsCount: Number(dependentsCount),
        annualLeaveQuota: Number(annualLeaveQuota),
        contract: {
          id: existingContract?.id,
          contractType,
          baseSalary: Number(baseSalary),
          allowances: Number(allowances),
          probationRate: Number(probationRate),
          startDate,
          endDate: endDate || undefined,
        },
      });
    } catch (err) {
      setErrorMessage((err as Error).message || 'Không thể lưu hồ sơ nhân sự.');
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white rounded-xl shadow-sm border border-slate-200 p-6 space-y-6"
    >
      <div className="border-b border-slate-200 pb-4">
        <h3 className="text-lg font-semibold text-slate-900">
          {initialData ? 'Cập nhật Hồ sơ Nhân viên & Hợp đồng' : 'Thêm mới Hồ sơ Nhân sự'}
        </h3>
        <p className="text-sm text-slate-500">
          Hệ thống sẽ tự động phân bổ Phòng ban nếu để trống dựa trên Chức danh và Vai trò.
        </p>
      </div>

      {errorMessage && (
        <div className="p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
          {errorMessage}
        </div>
      )}

      {/* Personal Profile Section */}
      <div className="space-y-4">
        <h4 className="text-sm font-semibold uppercase tracking-wider text-indigo-600">
          1. Thông tin Cá nhân & Tổ chức
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Họ và Tên *
            </label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Nguyễn Văn A"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Email công ty (Google Workspace) *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="vana.nguyen@mekonggreen.ai"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Số điện thoại
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0901234567"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Số CCCD / CMND (Dùng mã hóa Payslip PDF)
            </label>
            <input
              type="text"
              value={nationalId}
              onChange={(e) => setNationalId(e.target.value)}
              placeholder="079099001234"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Ngày sinh
            </label>
            <input
              type="date"
              value={dateOfBirth}
              onChange={(e) => setDateOfBirth(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Chức danh công việc
            </label>
            <input
              type="text"
              value={jobTitle}
              onChange={(e) => setJobTitle(e.target.value)}
              placeholder="Kỹ sư Phần mềm Cao cấp"
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Vai trò phân quyền hệ thống
            </label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as any)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            >
              <option value="EMPLOYEE">Nhân viên</option>
              <option value="MANAGER">Quản lý dự án (PM)</option>
              <option value="HR">Chuyên viên Nhân sự (HR)</option>
              <option value="ADMIN">Quản trị viên (Admin)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Phòng ban (Để trống để tự động gán)
            </label>
            <input
              type="text"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              placeholder="Tự động gán theo chức danh..."
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Số người phụ thuộc (Giảm trừ gia cảnh)
            </label>
            <input
              type="number"
              min={0}
              value={dependentsCount}
              onChange={(e) => setDependentsCount(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Quỹ phép năm (Ngày)
            </label>
            <input
              type="number"
              min={0}
              step={0.5}
              value={annualLeaveQuota}
              onChange={(e) => setAnnualLeaveQuota(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>
      </div>

      {/* Contract Section */}
      <div className="space-y-4 pt-4 border-t border-slate-200">
        <h4 className="text-sm font-semibold uppercase tracking-wider text-indigo-600">
          2. Thông tin Hợp đồng Lao động & Lương
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Loại hợp đồng
            </label>
            <select
              value={contractType}
              onChange={(e) => setContractType(e.target.value as any)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            >
              <option value="PROBATION">Hợp đồng thử việc</option>
              <option value="FIXED_TERM_1Y">Hợp đồng xác định thời hạn 1 năm</option>
              <option value="FIXED_TERM_3Y">Hợp đồng xác định thời hạn 3 năm</option>
              <option value="INDEFINITE">Hợp đồng không xác định thời hạn</option>
              <option value="CONTRACTOR">Chuyên gia / Cộng tác viên</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Lương cơ bản Gross (VND/tháng) *
            </label>
            <input
              type="number"
              min={0}
              step={500000}
              required
              value={baseSalary}
              onChange={(e) => setBaseSalary(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Phụ cấp định kỳ (VND/tháng)
            </label>
            <input
              type="number"
              min={0}
              step={100000}
              value={allowances}
              onChange={(e) => setAllowances(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Tỷ lệ hưởng lương (%)
            </label>
            <input
              type="number"
              min={1}
              max={100}
              value={probationRate}
              onChange={(e) => setProbationRate(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Ngày hiệu lực *
            </label>
            <input
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Ngày kết thúc (nếu có)
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>
        </div>
      </div>

      {/* Form Actions */}
      <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
          >
            Hủy bỏ
          </button>
        )}
        <button
          type="submit"
          disabled={isSubmitting}
          className="px-5 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 rounded-lg"
        >
          {isSubmitting ? 'Đang lưu...' : initialData ? 'Lưu cập nhật' : 'Tạo hồ sơ nhân sự'}
        </button>
      </div>
    </form>
  );
};
