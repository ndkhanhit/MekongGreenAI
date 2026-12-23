'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { EmployeeTable } from '../../../components/hr/EmployeeTable';
import { EmployeeForm } from '../../../components/hr/EmployeeForm';
import {
  HrApiClient,
  EmployeeRecord,
  EmployeeFilterParams,
  CreateOrUpdateEmployeePayload,
} from '../../../services/hr.service';

export default function HrEmployeesPage() {
  const [employees, setEmployees] = useState<EmployeeRecord[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [filters, setFilters] = useState<EmployeeFilterParams>({});
  const [isLoading, setIsLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<EmployeeRecord | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadEmployees = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await HrApiClient.getEmployees({
        ...filters,
        page,
        limit: 10,
      });
      setEmployees(res.data);
      setTotalPages(res.meta.totalPages);
      setTotal(res.meta.total);
    } catch {
      // Keep current list on transient error
    } finally {
      setIsLoading(false);
    }
  }, [filters, page]);

  useEffect(() => {
    loadEmployees();
  }, [loadEmployees]);

  const handleFormSubmit = async (payload: CreateOrUpdateEmployeePayload) => {
    setIsSubmitting(true);
    try {
      if (editingEmployee) {
        await HrApiClient.updateEmployee(editingEmployee.id, payload);
      } else {
        await HrApiClient.createEmployee(payload);
      }
      setShowForm(false);
      setEditingEmployee(null);
      await loadEmployees();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="max-w-7xl mx-auto p-6 space-y-6">
      {showForm ? (
        <EmployeeForm
          initialData={editingEmployee}
          isSubmitting={isSubmitting}
          onSubmit={handleFormSubmit}
          onCancel={() => {
            setShowForm(false);
            setEditingEmployee(null);
          }}
        />
      ) : (
        <EmployeeTable
          employees={employees}
          page={page}
          totalPages={totalPages}
          total={total}
          isLoading={isLoading}
          onPageChange={setPage}
          onFilterChange={(nextFilters) => {
            setPage(1);
            setFilters(nextFilters);
          }}
          onCreateNew={() => {
            setEditingEmployee(null);
            setShowForm(true);
          }}
          onEditEmployee={(emp) => {
            setEditingEmployee(emp);
            setShowForm(true);
          }}
        />
      )}
    </main>
  );
}
