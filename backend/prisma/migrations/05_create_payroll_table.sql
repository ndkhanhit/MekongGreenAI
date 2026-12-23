-- Migration 05: Create Payroll_Slips and Tax_Configs tables
-- Epic 1 - UC-01.7: Migration bảng Payroll_Slips

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'payroll_status') THEN
        CREATE TYPE payroll_status AS ENUM ('DRAFT', 'CONFIRMED', 'PAID', 'CANCELLED');
    END IF;
END$$;

CREATE TABLE IF NOT EXISTS tax_configs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    effective_year INT NOT NULL UNIQUE DEFAULT 2026,
    personal_deduction NUMERIC(15,2) NOT NULL DEFAULT 11000000.00,
    dependent_deduction NUMERIC(15,2) NOT NULL DEFAULT 4400000.00,
    bhxh_rate NUMERIC(5,4) NOT NULL DEFAULT 0.0800,
    bhyt_rate NUMERIC(5,4) NOT NULL DEFAULT 0.0150,
    bhtn_rate NUMERIC(5,4) NOT NULL DEFAULT 0.0100,
    max_insurance_salary NUMERIC(15,2) NOT NULL DEFAULT 46800000.00,
    overtime_multiplier_weekday NUMERIC(4,2) NOT NULL DEFAULT 1.50,
    overtime_multiplier_weekend NUMERIC(4,2) NOT NULL DEFAULT 2.00,
    overtime_multiplier_holiday NUMERIC(4,2) NOT NULL DEFAULT 3.00,
    standard_working_days INT NOT NULL DEFAULT 22,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payroll_slips (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    contract_id UUID REFERENCES contracts(id) ON DELETE SET NULL,
    month INT NOT NULL CHECK (month >= 1 AND month <= 12),
    year INT NOT NULL CHECK (year >= 2020 AND year <= 2100),
    working_days NUMERIC(4,1) NOT NULL DEFAULT 22.0,
    standard_working_days INT NOT NULL DEFAULT 22,
    base_salary NUMERIC(15,2) NOT NULL DEFAULT 0,
    allowances NUMERIC(15,2) NOT NULL DEFAULT 0,
    overtime_hours NUMERIC(5,2) NOT NULL DEFAULT 0,
    overtime_pay NUMERIC(15,2) NOT NULL DEFAULT 0,
    gross_salary NUMERIC(15,2) NOT NULL DEFAULT 0,
    bhxh_amount NUMERIC(15,2) NOT NULL DEFAULT 0,
    bhyt_amount NUMERIC(15,2) NOT NULL DEFAULT 0,
    bhtn_amount NUMERIC(15,2) NOT NULL DEFAULT 0,
    total_insurance NUMERIC(15,2) NOT NULL DEFAULT 0,
    personal_deduction NUMERIC(15,2) NOT NULL DEFAULT 11000000.00,
    dependent_deduction NUMERIC(15,2) NOT NULL DEFAULT 0,
    taxable_income NUMERIC(15,2) NOT NULL DEFAULT 0,
    personal_income_tax NUMERIC(15,2) NOT NULL DEFAULT 0,
    net_salary NUMERIC(15,2) NOT NULL DEFAULT 0,
    pdf_password_hint VARCHAR(120) DEFAULT 'CCCD hoặc Ngày sinh (DDMMYYYY)',
    status payroll_status NOT NULL DEFAULT 'DRAFT',
    generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    paid_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT uq_payroll_user_period UNIQUE (user_id, month, year)
);

CREATE INDEX IF NOT EXISTS idx_payroll_period ON payroll_slips(year, month);
CREATE INDEX IF NOT EXISTS idx_payroll_user_id ON payroll_slips(user_id);
CREATE INDEX IF NOT EXISTS idx_payroll_status ON payroll_slips(status);

INSERT INTO tax_configs (
    effective_year,
    personal_deduction,
    dependent_deduction,
    bhxh_rate,
    bhyt_rate,
    bhtn_rate,
    max_insurance_salary,
    standard_working_days,
    is_active
) VALUES (
    2026,
    11000000.00,
    4400000.00,
    0.0800,
    0.0150,
    0.0100,
    46800000.00,
    22,
    TRUE
) ON CONFLICT (effective_year) DO NOTHING;
