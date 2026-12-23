export interface ContractRecord {
  id?: string;
  contractNumber?: string;
  contractType: 'PROBATION' | 'FIXED_TERM_1Y' | 'FIXED_TERM_3Y' | 'INDEFINITE' | 'CONTRACTOR';
  baseSalary: number;
  allowances?: number;
  probationRate?: number;
  startDate: string;
  endDate?: string;
  signedDate?: string;
  status?: 'DRAFT' | 'ACTIVE' | 'EXPIRED' | 'TERMINATED';
  notes?: string;
}

export interface EmployeeRecord {
  id: string;
  employeeCode: string;
  email: string;
  fullName: string;
  phone?: string;
  dateOfBirth?: string;
  nationalId?: string;
  role: 'ADMIN' | 'HR' | 'MANAGER' | 'EMPLOYEE';
  department: string;
  jobTitle?: string;
  managerId?: string;
  dependentsCount: number;
  annualLeaveQuota: number;
  status: 'ACTIVE' | 'INACTIVE' | 'ON_LEAVE' | 'TERMINATED';
  contracts?: ContractRecord[];
  createdAt?: string;
}

export interface EmployeeFilterParams {
  page?: number;
  limit?: number;
  search?: string;
  department?: string;
  role?: string;
  status?: string;
}

export interface PaginatedEmployeesResponse {
  data: EmployeeRecord[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface CreateOrUpdateEmployeePayload {
  email: string;
  fullName: string;
  phone?: string;
  dateOfBirth?: string;
  nationalId?: string;
  role?: 'ADMIN' | 'HR' | 'MANAGER' | 'EMPLOYEE';
  department?: string;
  jobTitle?: string;
  managerId?: string;
  dependentsCount?: number;
  annualLeaveQuota?: number;
  status?: 'ACTIVE' | 'INACTIVE' | 'ON_LEAVE' | 'TERMINATED';
  contract?: ContractRecord;
}

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1';

export class HrApiClient {
  private static getHeaders(): HeadersInit {
    const token =
      typeof window !== 'undefined' ? window.localStorage.getItem('hris_access_token') : null;
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }

  static async getEmployees(
    params: EmployeeFilterParams = {},
  ): Promise<PaginatedEmployeesResponse> {
    const query = new URLSearchParams();
    if (params.page) query.set('page', String(params.page));
    if (params.limit) query.set('limit', String(params.limit));
    if (params.search) query.set('search', params.search);
    if (params.department) query.set('department', params.department);
    if (params.role) query.set('role', params.role);
    if (params.status) query.set('status', params.status);

    const response = await fetch(`${API_BASE_URL}/hr/employees?${query.toString()}`, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch employees (${response.status})`);
    }

    return response.json();
  }

  static async getEmployeeById(id: string): Promise<EmployeeRecord> {
    const response = await fetch(`${API_BASE_URL}/hr/employees/${id}`, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch employee ${id} (${response.status})`);
    }

    return response.json();
  }

  static async createEmployee(
    payload: CreateOrUpdateEmployeePayload,
  ): Promise<EmployeeRecord> {
    const response = await fetch(`${API_BASE_URL}/hr/employees`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      throw new Error(errorBody.message || `Failed to create employee (${response.status})`);
    }

    return response.json();
  }

  static async updateEmployee(
    id: string,
    payload: Partial<CreateOrUpdateEmployeePayload>,
  ): Promise<EmployeeRecord> {
    const response = await fetch(`${API_BASE_URL}/hr/employees/${id}`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      throw new Error(errorBody.message || `Failed to update employee (${response.status})`);
    }

    return response.json();
  }
}
