-- Migration 07: SRS v2.0 Upgrade
-- UC-04.1: Update Attendance_Records (total_working_hours, qr_session_id, verified_ip, device_id) & create Wifi_Configs
-- UC-04B.1: Create User_Devices (WebAuthn/Passkey hardware binding managed exclusively by Admin)
-- SRS Ch.4 & Ch.5: Create Audit_Logs, add WFH leave type, APPROVED payroll status, AES-256 encrypted salary fields, over_allocated flag

-- 1. Extend existing PostgreSQL ENUM types safely
ALTER TYPE check_in_method ADD VALUE IF NOT EXISTS 'QR';
ALTER TYPE leave_request_type ADD VALUE IF NOT EXISTS 'WFH';
ALTER TYPE payroll_status ADD VALUE IF NOT EXISTS 'APPROVED';

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'device_binding_status') THEN
        CREATE TYPE device_binding_status AS ENUM ('ACTIVE', 'REVOKED');
    END IF;
END$$;

-- 2. Create Wifi_Configs table (UC-04.1 / UC-04.6)
CREATE TABLE IF NOT EXISTS wifi_configs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    router_name VARCHAR(150) NOT NULL,
    public_ip VARCHAR(64) NOT NULL UNIQUE,
    office_location VARCHAR(200) NOT NULL DEFAULT 'MekongGreenAI HQ',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    updated_by UUID REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_wifi_configs_active ON wifi_configs(is_active);

-- 3. Create User_Devices table (UC-04B.1)
CREATE TABLE IF NOT EXISTS user_devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    device_credential_id VARCHAR(255) NOT NULL UNIQUE,
    public_key TEXT NOT NULL,
    device_name VARCHAR(100) NOT NULL DEFAULT 'Personal Mobile Device',
    status device_binding_status NOT NULL DEFAULT 'ACTIVE',
    registered_by UUID REFERENCES users(id) ON DELETE SET NULL,
    registered_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    revoked_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_devices_user_id ON user_devices(user_id);
CREATE INDEX IF NOT EXISTS idx_user_devices_status ON user_devices(status);

-- 4. Update Attendance_Records table (UC-04.1)
ALTER TABLE attendance_records
    ADD COLUMN IF NOT EXISTS total_working_hours NUMERIC(5,2) NOT NULL DEFAULT 0,
    ADD COLUMN IF NOT EXISTS break_hours NUMERIC(4,2) NOT NULL DEFAULT 1.00,
    ADD COLUMN IF NOT EXISTS qr_session_id VARCHAR(128),
    ADD COLUMN IF NOT EXISTS verified_ip VARCHAR(64),
    ADD COLUMN IF NOT EXISTS verified_router VARCHAR(150),
    ADD COLUMN IF NOT EXISTS device_id UUID REFERENCES user_devices(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_attendance_device_id ON attendance_records(device_id);
CREATE INDEX IF NOT EXISTS idx_attendance_qr_session ON attendance_records(qr_session_id);

-- 5. Update Contracts, Project_Schedules & Payroll_Slips for SRS v2.0 (AES-256, Force Override, Incomplete Attendance)
ALTER TABLE contracts
    ADD COLUMN IF NOT EXISTS encrypted_base_salary TEXT,
    ADD COLUMN IF NOT EXISTS insurance_rate NUMERIC(5,2) NOT NULL DEFAULT 10.50;

ALTER TABLE project_schedules
    ADD COLUMN IF NOT EXISTS is_over_allocated BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS created_by UUID REFERENCES users(id) ON DELETE SET NULL;

ALTER TABLE payroll_slips
    ADD COLUMN IF NOT EXISTS encrypted_gross_salary TEXT,
    ADD COLUMN IF NOT EXISTS encrypted_net_salary TEXT,
    ADD COLUMN IF NOT EXISTS incomplete_attendance BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS approved_by UUID REFERENCES users(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ;

-- 6. Create immutable Audit_Logs table (SRS Ch.4 Auditability)
CREATE TABLE IF NOT EXISTS audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    actor_id UUID REFERENCES users(id) ON DELETE SET NULL,
    action VARCHAR(100) NOT NULL,
    resource_type VARCHAR(64) NOT NULL,
    resource_id VARCHAR(128),
    details JSONB,
    ip_address VARCHAR(64),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_actor ON audit_logs(actor_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at DESC);

-- 7. Seed default corporate WiFi router whitelist entries
INSERT INTO wifi_configs (id, router_name, public_ip, office_location, is_active, updated_by) VALUES
    ('60000000-0000-0000-0000-000000000001', 'MekongGreenAI HQ - Local Loopback (IPv4)', '127.0.0.1', 'HQ Floor 5 - Dev/Local Gateway', TRUE, '00000000-0000-0000-0000-000000000001'),
    ('60000000-0000-0000-0000-000000000002', 'MekongGreenAI HQ - Local Loopback (IPv6)', '::1', 'HQ Floor 5 - Dev/Local Gateway', TRUE, '00000000-0000-0000-0000-000000000001'),
    ('60000000-0000-0000-0000-000000000003', 'MekongGreenAI HQ - Main Fiber LAN', '192.168.1.0/24', 'HQ Floor 5 - District 1, HCMC', TRUE, '00000000-0000-0000-0000-000000000001'),
    ('60000000-0000-0000-0000-000000000004', 'MekongGreenAI HQ - Corporate VPN Subnet', '10.0.0.0/8', 'HQ Core Network', TRUE, '00000000-0000-0000-0000-000000000001'),
    ('60000000-0000-0000-0000-000000000005', 'MekongGreenAI HQ - Viettel Static IP', '113.161.72.100', 'HQ Main Router (Primary ISP)', TRUE, '00000000-0000-0000-0000-000000000001')
ON CONFLICT (public_ip) DO NOTHING;

-- 8. Seed initial bound device for CEO demo account (for quick testing; other users can be bound via UC-04B flow)
INSERT INTO user_devices (id, user_id, device_credential_id, public_key, device_name, status, registered_by) VALUES
    (
        '70000000-0000-0000-0000-000000000001',
        '00000000-0000-0000-0000-000000000001',
        'cred-demo-emp0001-iphone16pro',
        'demo-pubkey-emp0001-webauthn-fido2-key',
        'iPhone 16 Pro - Safari (WebAuthn)',
        'ACTIVE',
        '00000000-0000-0000-0000-000000000001'
    ),
    (
        '70000000-0000-0000-0000-000000000002',
        '00000000-0000-0000-0000-000000000002',
        'cred-demo-emp0002-pixel9pro',
        'demo-pubkey-emp0002-webauthn-fido2-key',
        'Google Pixel 9 Pro - Chrome (WebAuthn)',
        'ACTIVE',
        '00000000-0000-0000-0000-000000000001'
    )
ON CONFLICT (device_credential_id) DO NOTHING;
