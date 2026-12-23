-- Migration 02: Create Contracts table linked to Users
-- Epic 1 - UC-01.4: Migration bảng Contracts liên kết user_id

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'contract_type') THEN
        CREATE TYPE contract_type AS ENUM (
            'PROBATION',
            'FIXED_TERM_1Y',
            'FIXED_TERM_3Y',
            'INDEFINITE',
            'CONTRACTOR'
        );
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'contract_status') THEN
        CREATE TYPE contract_status AS ENUM (
            'DRAFT',
            'ACTIVE',
            'EXPIRED',
            'TERMINATED'
        );
    END IF;
END$$;

CREATE TABLE IF NOT EXISTS contracts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    contract_number VARCHAR(64) NOT NULL UNIQUE,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    contract_type contract_type NOT NULL DEFAULT 'FIXED_TERM_1Y',
    base_salary NUMERIC(15,2) NOT NULL CHECK (base_salary >= 0),
    allowances NUMERIC(15,2) NOT NULL DEFAULT 0 CHECK (allowances >= 0),
    insurance_salary_base NUMERIC(15,2),
    probation_rate NUMERIC(5,2) NOT NULL DEFAULT 100.00 CHECK (probation_rate > 0 AND probation_rate <= 100),
    start_date DATE NOT NULL,
    end_date DATE,
    signed_date DATE DEFAULT CURRENT_DATE,
    status contract_status NOT NULL DEFAULT 'ACTIVE',
    document_url TEXT,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_contract_dates CHECK (end_date IS NULL OR end_date >= start_date)
);

CREATE INDEX IF NOT EXISTS idx_contracts_user_id ON contracts(user_id);
CREATE INDEX IF NOT EXISTS idx_contracts_status ON contracts(status);
CREATE INDEX IF NOT EXISTS idx_contracts_dates ON contracts(start_date, end_date);
