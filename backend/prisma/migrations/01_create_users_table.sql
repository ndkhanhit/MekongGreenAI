-- Migration 01: Create Users, Departments, and Assigned Devices tables
-- Epic 1 - UC-01.3: Migration bảng Users (role, department)

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
        CREATE TYPE user_role AS ENUM ('ADMIN', 'HR', 'MANAGER', 'EMPLOYEE');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_status') THEN
        CREATE TYPE user_status AS ENUM ('ACTIVE', 'INACTIVE', 'ON_LEAVE', 'TERMINATED');
    END IF;
END$$;

CREATE TABLE IF NOT EXISTS departments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(32) NOT NULL UNIQUE,
    name VARCHAR(120) NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_code VARCHAR(32) NOT NULL UNIQUE,
    email VARCHAR(255) NOT NULL UNIQUE,
    full_name VARCHAR(150) NOT NULL,
    avatar_url TEXT,
    google_id VARCHAR(128) UNIQUE,
    phone VARCHAR(32),
    date_of_birth DATE,
    national_id VARCHAR(32) UNIQUE,
    role user_role NOT NULL DEFAULT 'EMPLOYEE',
    department VARCHAR(100) NOT NULL,
    department_id UUID REFERENCES departments(id) ON DELETE SET NULL,
    job_title VARCHAR(120),
    manager_id UUID REFERENCES users(id) ON DELETE SET NULL,
    dependents_count INT NOT NULL DEFAULT 0 CHECK (dependents_count >= 0),
    annual_leave_quota NUMERIC(4,1) NOT NULL DEFAULT 12.0 CHECK (annual_leave_quota >= 0),
    status user_status NOT NULL DEFAULT 'ACTIVE',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS assigned_devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    device_name VARCHAR(150) NOT NULL,
    asset_code VARCHAR(64) NOT NULL UNIQUE,
    device_type VARCHAR(64) NOT NULL DEFAULT 'LAPTOP',
    serial_number VARCHAR(100),
    assigned_date DATE NOT NULL DEFAULT CURRENT_DATE,
    returned_date DATE,
    status VARCHAR(32) NOT NULL DEFAULT 'BORROWED',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_department ON users(department);
CREATE INDEX IF NOT EXISTS idx_users_manager_id ON users(manager_id);
CREATE INDEX IF NOT EXISTS idx_users_status ON users(status);
CREATE INDEX IF NOT EXISTS idx_assigned_devices_user_id ON assigned_devices(user_id);
