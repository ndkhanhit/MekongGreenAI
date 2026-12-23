-- Migration 03: Create Attendance_Records and Leave_Requests tables
-- Epic 1 - UC-01.5: Migration bảng Attendance_Records, Leave_Requests

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'check_in_method') THEN
        CREATE TYPE check_in_method AS ENUM ('WIFI', 'GPS', 'HYBRID', 'MANUAL');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'attendance_status') THEN
        CREATE TYPE attendance_status AS ENUM ('ON_TIME', 'LATE', 'EARLY_LEAVE', 'ABSENT', 'COMPLETED');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'leave_request_type') THEN
        CREATE TYPE leave_request_type AS ENUM (
            'ANNUAL_LEAVE',
            'SICK_LEAVE',
            'UNPAID_LEAVE',
            'MATERNITY_LEAVE',
            'OVERTIME'
        );
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'approval_status') THEN
        CREATE TYPE approval_status AS ENUM ('PENDING', 'APPROVED', 'REJECTED', 'CANCELLED');
    END IF;
END$$;

CREATE TABLE IF NOT EXISTS attendance_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    work_date DATE NOT NULL DEFAULT CURRENT_DATE,
    check_in_time TIMESTAMPTZ,
    check_out_time TIMESTAMPTZ,
    check_in_ip VARCHAR(64),
    check_out_ip VARCHAR(64),
    latitude NUMERIC(10,7),
    longitude NUMERIC(10,7),
    distance_from_office_meters NUMERIC(10,2),
    method check_in_method NOT NULL DEFAULT 'WIFI',
    working_hours NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (working_hours >= 0),
    overtime_hours NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (overtime_hours >= 0),
    status attendance_status NOT NULL DEFAULT 'ON_TIME',
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_attendance_user_date UNIQUE (user_id, work_date)
);

CREATE TABLE IF NOT EXISTS leave_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    approver_id UUID REFERENCES users(id) ON DELETE SET NULL,
    request_type leave_request_type NOT NULL DEFAULT 'ANNUAL_LEAVE',
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    total_days NUMERIC(4,1) NOT NULL DEFAULT 1.0 CHECK (total_days >= 0),
    overtime_hours NUMERIC(5,2) NOT NULL DEFAULT 0 CHECK (overtime_hours >= 0),
    reason TEXT NOT NULL,
    status approval_status NOT NULL DEFAULT 'PENDING',
    approver_comment TEXT,
    slack_notified BOOLEAN NOT NULL DEFAULT FALSE,
    approved_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_leave_dates CHECK (end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS idx_attendance_user_date ON attendance_records(user_id, work_date);
CREATE INDEX IF NOT EXISTS idx_attendance_work_date ON attendance_records(work_date);
CREATE INDEX IF NOT EXISTS idx_leave_requests_user_id ON leave_requests(user_id);
CREATE INDEX IF NOT EXISTS idx_leave_requests_approver_id ON leave_requests(approver_id);
CREATE INDEX IF NOT EXISTS idx_leave_requests_status ON leave_requests(status);
