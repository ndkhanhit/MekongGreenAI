import assert from 'node:assert/strict';

const API_BASE = process.env.API_BASE_URL || 'http://localhost:4000/api/v1';
const FE_BASE = process.env.FRONTEND_URL || 'http://localhost:3001';

const ADMIN_ID = '00000000-0000-0000-0000-000000000001'; // CEO (ADMIN)
const MANAGER_ID = '00000000-0000-0000-0000-000000000002'; // Engineering Manager (MANAGER)
const ENGINEER_ID = '00000000-0000-0000-0000-000000000004'; // Senior Backend Engineer (EMPLOYEE)
const DESIGNER_ID = '00000000-0000-0000-0000-000000000005'; // Product Designer (EMPLOYEE)
const PROJECT_ID = '30000000-0000-0000-0000-000000000001';
const ADMIN_BOUND_CRED = 'cred-demo-emp0001-iphone16pro';

let passed = 0;
let failed = 0;

async function runStep(name, fn) {
  try {
    await fn();
    console.log(`✅ [PASS] ${name}`);
    passed += 1;
  } catch (err) {
    console.error(`❌ [FAIL] ${name}:`, err.message);
    failed += 1;
  }
}

async function main() {
  console.log('====================================================================');
  console.log('🚀 RUNNING MEGA HRIS SRS v2.0 FULL-SYSTEM E2E VERIFICATION SUITE');
  console.log('====================================================================\n');

  let createdEmployeeId = null;
  let createdLeaveRequestId = null;
  let createdWifiId = null;
  let freshQrToken = null;
  let enrollmentToken = null;
  let boundDeviceId = null;

  // =========================================================================
  // EPIC 2 / UC-02: Core HR CRUD + AES-256 Salary Encryption + Validation
  // =========================================================================
  await runStep('UC-02.1: [GET] /api/v1/hr/employees returns paginated employee list', async () => {
    const res = await fetch(`${API_BASE}/hr/employees?page=1&limit=10`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(Array.isArray(body.data) && body.data.length >= 5);
  });

  await runStep('UC-02.2: [POST] /api/v1/hr/employees creates employee, auto-assigns dept & encrypts AES-256 salary', async () => {
    const uniqueEmail = `qa.v2.${Date.now()}@mekonggreen.ai`;
    const res = await fetch(`${API_BASE}/hr/employees`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-id': ADMIN_ID },
      body: JSON.stringify({
        fullName: 'Đỗ Hoàng Quân',
        email: uniqueEmail,
        phone: '0918889999',
        dateOfBirth: '1997-04-10',
        nationalId: `079097${String(Date.now()).slice(-6)}`,
        role: 'EMPLOYEE',
        jobTitle: 'Automation QA Engineer',
        dependentsCount: 1,
        annualLeaveQuota: 12,
        contract: {
          contractType: 'FIXED_TERM_1Y',
          baseSalary: 30000000,
          allowances: 2000000,
          probationRate: 100,
          startDate: '2026-01-01',
          endDate: '2026-12-31',
        },
      }),
    });
    assert.equal(res.status, 201);
    const created = await res.json();
    assert.equal(created.department, 'Engineering');
    assert.ok(
      created.contracts?.[0]?.encryptedBaseSalary?.startsWith('aes256gcm:'),
      'base_salary must be AES-256-GCM encrypted',
    );
    createdEmployeeId = created.id;

    // Duplicate email -> HTTP 409 ERR_EMAIL_EXISTS
    const dupRes = await fetch(`${API_BASE}/hr/employees`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-id': ADMIN_ID },
      body: JSON.stringify({ fullName: 'Duplicate Test', email: uniqueEmail }),
    });
    assert.equal(dupRes.status, 409);
  });

  await runStep('UC-02.3: [PUT] /api/v1/hr/employees/:id rejects invalid contract dates & updates valid payload', async () => {
    assert.ok(createdEmployeeId);
    const badRes = await fetch(`${API_BASE}/hr/employees/${createdEmployeeId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'x-user-id': ADMIN_ID },
      body: JSON.stringify({
        contract: { baseSalary: 32000000, startDate: '2026-12-31', endDate: '2026-01-01' },
      }),
    });
    assert.equal(badRes.status, 400);

    const okRes = await fetch(`${API_BASE}/hr/employees/${createdEmployeeId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', 'x-user-id': ADMIN_ID },
      body: JSON.stringify({
        jobTitle: 'Senior QA Automation Engineer',
        dependentsCount: 2,
      }),
    });
    assert.equal(okRes.status, 200);
  });

  // =========================================================================
  // EPIC 2 / UC-03: Google SSO, HttpOnly Refresh Cookie, Profile & Org Chart
  // =========================================================================
  await runStep('UC-03.1: [POST] /api/v1/auth/google/callback issues JWT & HttpOnly Refresh Cookie', async () => {
    const res = await fetch(`${API_BASE}/auth/google/callback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'bang.le@mekonggreen.ai' }),
    });
    assert.equal(res.status, 201);
    const body = await res.json();
    assert.ok(body.access_token && body.expires_in === 900);
    const setCookie = res.headers.get('set-cookie') || '';
    assert.ok(setCookie.includes('hris_refresh_token'), 'must set HttpOnly refresh cookie');

    // Personal Gmail outside org domain -> HTTP 403
    const badDomain = await fetch(`${API_BASE}/auth/google/callback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'outsider@gmail.com' }),
    });
    assert.equal(badDomain.status, 403);
  });

  await runStep('UC-03.2..03.3: [GET] /users/me & /users/org-chart return devices, bound WebAuthn & tree', async () => {
    const meRes = await fetch(`${API_BASE}/users/me?userId=${ADMIN_ID}`);
    assert.equal(meRes.status, 200);
    const profile = await meRes.json();
    assert.ok(profile.borrowedDevices.length >= 2);
    assert.ok(profile.boundAttendanceDevice?.status === 'ACTIVE');

    const orgRes = await fetch(`${API_BASE}/users/org-chart`);
    assert.equal(orgRes.status, 200);
    const graph = await orgRes.json();
    assert.ok(graph.nodes.length >= 5 && graph.edges.length >= 4);
  });

  // =========================================================================
  // EPIC 3 / UC-04: Dynamic QR (Redis TTL 60s), CompanyWifiGuard & Auto Hours
  // =========================================================================
  await runStep('UC-04.6: [GET/POST/PUT/DELETE] /api/v1/admin/wifi-config manages corporate WiFi routers', async () => {
    const listRes = await fetch(`${API_BASE}/admin/wifi-config`, {
      headers: { 'x-user-id': ADMIN_ID },
    });
    assert.equal(listRes.status, 200);
    const listBody = await listRes.json();
    assert.ok(listBody.data.length >= 3);

    const testIp = `198.51.100.${Math.floor(10 + Math.random() * 200)}`;
    const addRes = await fetch(`${API_BASE}/admin/wifi-config`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-id': ADMIN_ID },
      body: JSON.stringify({
        router_name: 'E2E Test Branch Router',
        public_ip: testIp,
        office_location: 'Branch Lab',
      }),
    });
    assert.equal(addRes.status, 201);
    const created = await addRes.json();
    createdWifiId = created.id;

    // Clean up test router
    const delRes = await fetch(`${API_BASE}/admin/wifi-config/${createdWifiId}`, {
      method: 'DELETE',
      headers: { 'x-user-id': ADMIN_ID },
    });
    assert.equal(delRes.status, 200);
  });

  await runStep('UC-04.2: [GET] /api/v1/attendance/qr-token generates HMAC-SHA256 dynamic QR SVG (TTL 60s)', async () => {
    const res = await fetch(`${API_BASE}/attendance/qr-token`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(body.qr_token && body.qr_session_id);
    assert.ok(body.qr_code_svg.includes('<svg'));
    assert.equal(body.ttl_seconds, 60);
    freshQrToken = body.qr_token;
  });

  await runStep('UC-04.3 (E1): CompanyWifiGuard blocks external 4G/5G IP with HTTP 403 ERR_INVALID_WIFI', async () => {
    const res = await fetch(`${API_BASE}/attendance/qr-checkin`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': ADMIN_ID,
        'x-forwarded-for': '203.0.113.99',
      },
      body: JSON.stringify({
        qr_token: freshQrToken,
        device_credential_id: ADMIN_BOUND_CRED,
        webauthn_signature: 'valid-webauthn-sig-12345678',
      }),
    });
    assert.equal(res.status, 403);
    const body = await res.json();
    assert.equal(body.errorCode, 'ERR_INVALID_WIFI');
  });

  await runStep('UC-04.2 (E2): QrCodeService blocks forged/expired QR token with HTTP 400 ERR_QR_EXPIRED', async () => {
    const res = await fetch(`${API_BASE}/attendance/qr-checkin`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': ADMIN_ID,
      },
      body: JSON.stringify({
        qr_token: 'tampered_or_expired_qr.invalidsig',
        device_credential_id: ADMIN_BOUND_CRED,
        webauthn_signature: 'valid-webauthn-sig-12345678',
      }),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.errorCode, 'ERR_QR_EXPIRED');
  });

  await runStep('UC-04B.5 (E3): DeviceVerificationGuard blocks unbound/foreign device with HTTP 403 ERR_UNBOUND_DEVICE', async () => {
    const res = await fetch(`${API_BASE}/attendance/qr-checkin`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-user-id': ADMIN_ID,
      },
      body: JSON.stringify({
        qr_token: freshQrToken,
        device_credential_id: 'foreign-unknown-device-999',
        webauthn_signature: 'valid-webauthn-sig-12345678',
      }),
    });
    assert.equal(res.status, 403);
    const body = await res.json();
    assert.equal(body.errorCode, 'ERR_UNBOUND_DEVICE');
  });

  await runStep('UC-04.4..04.5: 4-Layer QR Check-in -> Anti-Spam 409 -> QR Check-out & Auto Working Hours', async () => {
    // Ensure a clean start if today already had an open check-in
    await fetch(`${API_BASE}/attendance/qr-checkout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-id': ADMIN_ID },
      body: JSON.stringify({
        qr_token: freshQrToken,
        device_credential_id: ADMIN_BOUND_CRED,
        webauthn_signature: 'valid-webauthn-sig-12345678',
      }),
    });

    // 1. QR Check-in
    const inRes = await fetch(`${API_BASE}/attendance/qr-checkin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-id': ADMIN_ID },
      body: JSON.stringify({
        qr_token: freshQrToken,
        device_credential_id: ADMIN_BOUND_CRED,
        webauthn_signature: 'valid-webauthn-sig-12345678',
      }),
    });
    assert.equal(inRes.status, 200);
    const inBody = await inRes.json();
    assert.equal(inBody.employee_name, 'Lê Văn Bằng');
    assert.ok(inBody.verified_router && inBody.qr_session_id);

    // 2. Duplicate QR Check-in within 5m -> HTTP 409 ERR_ALREADY_CHECKED_IN
    const dupIn = await fetch(`${API_BASE}/attendance/qr-checkin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-id': ADMIN_ID },
      body: JSON.stringify({
        qr_token: freshQrToken,
        device_credential_id: ADMIN_BOUND_CRED,
        webauthn_signature: 'valid-webauthn-sig-12345678',
      }),
    });
    assert.equal(dupIn.status, 409);
    const dupBody = await dupIn.json();
    assert.equal(dupBody.errorCode, 'ERR_ALREADY_CHECKED_IN');

    // 3. QR Check-out & Total Working Hours Calculation
    const outRes = await fetch(`${API_BASE}/attendance/qr-checkout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-id': ADMIN_ID },
      body: JSON.stringify({
        qr_token: freshQrToken,
        device_credential_id: ADMIN_BOUND_CRED,
        webauthn_signature: 'valid-webauthn-sig-12345678',
      }),
    });
    assert.equal(outRes.status, 200);
    const outBody = await outRes.json();
    assert.equal(outBody.status, 'COMPLETED');
    assert.ok(typeof outBody.total_working_hours === 'number' && outBody.total_working_hours > 0);

    // 4. Personal Attendance History
    const histRes = await fetch(`${API_BASE}/attendance/history?userId=${ADMIN_ID}`);
    assert.equal(histRes.status, 200);
    const histBody = await histRes.json();
    assert.ok(histBody.data.length >= 1);
  });

  // =========================================================================
  // EPIC 3 / UC-04B: Admin-Only Hardware Device Binding & Revocation
  // =========================================================================
  await runStep('UC-04B.2 (E1): Non-Admin calling device-enrollment is strictly blocked (HTTP 403 ERR_ADMIN_ONLY)', async () => {
    const res = await fetch(`${API_BASE}/admin/users/${ENGINEER_ID}/device-enrollment`, {
      method: 'POST',
      headers: { 'x-user-id': ENGINEER_ID },
    });
    assert.equal(res.status, 403);
    const body = await res.json();
    assert.equal(body.errorCode, 'ERR_ADMIN_ONLY');
  });

  await runStep('UC-04B.2..04B.4: Admin issues QR -> Wrong user 403 -> Correct user binds -> Replay 410 -> Admin revokes', async () => {
    // 1. Admin creates 5-min single-use enrollment token for ENGINEER_ID
    const enrollRes = await fetch(`${API_BASE}/admin/users/${ENGINEER_ID}/device-enrollment`, {
      method: 'POST',
      headers: { 'x-user-id': ADMIN_ID },
    });
    assert.equal(enrollRes.status, 200);
    const enrollBody = await enrollRes.json();
    assert.ok(enrollBody.enrollment_token && enrollBody.enrollment_qr_svg.includes('<svg'));
    enrollmentToken = enrollBody.enrollment_token;

    // 2. Wrong employee (DESIGNER_ID) scans token -> HTTP 403 ERR_USER_MISMATCH
    const mismatchRes = await fetch(`${API_BASE}/devices/bind`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-id': DESIGNER_ID },
      body: JSON.stringify({
        enrollment_token: enrollmentToken,
        device_credential_id: `cred-mismatch-${Date.now()}`,
        public_key: 'fido2-key-mismatch',
        device_name: 'Wrong Phone',
      }),
    });
    assert.equal(mismatchRes.status, 403);
    const mismatchBody = await mismatchRes.json();
    assert.equal(mismatchBody.errorCode, 'ERR_USER_MISMATCH');

    // 3. Correct employee (ENGINEER_ID) binds WebAuthn device -> HTTP 201 ACTIVE
    const credId = `cred-e2e-eng-${Date.now()}`;
    const bindRes = await fetch(`${API_BASE}/devices/bind`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-id': ENGINEER_ID },
      body: JSON.stringify({
        enrollment_token: enrollmentToken,
        device_credential_id: credId,
        public_key: 'fido2-pubkey-e2e-engineer',
        device_name: 'iPhone 16 Pro (E2E Test)',
      }),
    });
    assert.equal(bindRes.status, 201);
    const bindBody = await bindRes.json();
    assert.equal(bindBody.status, 'ACTIVE');
    assert.equal(bindBody.registered_by, ADMIN_ID);
    boundDeviceId = bindBody.device_id;

    // 4. Reusing single-use token -> HTTP 410 Gone ERR_TOKEN_EXPIRED
    const replayRes = await fetch(`${API_BASE}/devices/bind`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-id': ENGINEER_ID },
      body: JSON.stringify({
        enrollment_token: enrollmentToken,
        device_credential_id: `cred-replay-${Date.now()}`,
        public_key: 'fido2-key-replay',
      }),
    });
    assert.equal(replayRes.status, 410);
    const replayBody = await replayRes.json();
    assert.equal(replayBody.errorCode, 'ERR_TOKEN_EXPIRED');

    // 5. Admin lists devices & revokes bound device -> HTTP 200 REVOKED
    const listDevRes = await fetch(`${API_BASE}/admin/devices`, {
      headers: { 'x-user-id': ADMIN_ID },
    });
    assert.equal(listDevRes.status, 200);

    const revokeRes = await fetch(`${API_BASE}/admin/devices/${boundDeviceId}`, {
      method: 'DELETE',
      headers: { 'x-user-id': ADMIN_ID },
    });
    assert.equal(revokeRes.status, 200);
    const revokeBody = await revokeRes.json();
    assert.equal(revokeBody.status, 'REVOKED');

    // 6. Revoked device is immediately blocked from QR check-in -> HTTP 403 ERR_UNBOUND_DEVICE
    const blockedRes = await fetch(`${API_BASE}/attendance/qr-checkin`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-id': ENGINEER_ID },
      body: JSON.stringify({
        qr_token: freshQrToken,
        device_credential_id: credId,
        webauthn_signature: 'valid-webauthn-sig-12345678',
      }),
    });
    assert.equal(blockedRes.status, 403);
    const blockedBody = await blockedRes.json();
    assert.equal(blockedBody.errorCode, 'ERR_UNBOUND_DEVICE');
  });

  // =========================================================================
  // EPIC 3 / UC-05: Leave (incl. WFH), Overlap Check & PM Approval via v2 API
  // =========================================================================
  await runStep('UC-05: [POST] /api/v1/leaves (WFH) & [PATCH] /api/v1/leaves/:id/approve work cleanly', async () => {
    const randomDay = 10 + Math.floor(Math.random() * 15);
    const futureYear = 2027 + Math.floor(Math.random() * 3);
    const dateStr = `${futureYear}-08-${String(randomDay).padStart(2, '0')}`;

    const createRes = await fetch(`${API_BASE}/leaves`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: DESIGNER_ID,
        type: 'WFH',
        startDate: dateStr,
        endDate: dateStr,
        reason: 'Work from home để tập trung hoàn thiện Design System v2.0',
      }),
    });
    assert.equal(createRes.status, 201);
    const created = await createRes.json();
    assert.equal(created.requestType, 'WFH');
    createdLeaveRequestId = created.id;

    // Overlapping date rejected -> HTTP 400 ERR_OVERLAPPING_REQUEST
    const overlapRes = await fetch(`${API_BASE}/leaves`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: DESIGNER_ID,
        type: 'WFH',
        startDate: dateStr,
        endDate: dateStr,
        reason: 'Trùng ngày đăng ký kiểm tra ngoại lệ overlap',
      }),
    });
    assert.equal(overlapRes.status, 400);

    // Approve via SRS v2 PATCH /api/v1/leaves/:id/approve
    const approveRes = await fetch(`${API_BASE}/leaves/${createdLeaveRequestId}/approve`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        approverId: MANAGER_ID,
        decision: 'APPROVED',
        approverComment: 'Approved WFH request',
      }),
    });
    assert.equal(approveRes.status, 200);
    const approved = await approveRes.json();
    assert.equal(approved.status, 'APPROVED');
  });

  // =========================================================================
  // EPIC 4 / UC-06: Schedule Allocation 409 Over-Allocation Warning & Force Override
  // =========================================================================
  await runStep('UC-06: [GET] /schedule/bench & [POST] /projects/:id/members (409 Warning -> Force Override)', async () => {
    const benchRes = await fetch(`${API_BASE}/schedule/bench`);
    assert.equal(benchRes.status, 200);
    const bench = await benchRes.json();
    assert.ok(Array.isArray(bench) && bench.length > 0);

    // Without force_allocate -> HTTP 409 WARN_OVER_ALLOCATION + bench_candidates
    const warnRes = await fetch(`${API_BASE}/projects/${PROJECT_ID}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: ENGINEER_ID,
        projectRole: 'Principal Architect',
        allocationPercentage: 30,
        startDate: '2026-11-15',
        endDate: '2026-12-15',
        force_allocate: false,
      }),
    });
    assert.equal(warnRes.status, 409);
    const warnBody = await warnRes.json();
    assert.equal(warnBody.errorCode, 'WARN_OVER_ALLOCATION');
    assert.ok(Array.isArray(warnBody.bench_candidates));

    // With force_allocate: true -> HTTP 201 + isOverAllocated = true
    const forceRes = await fetch(`${API_BASE}/projects/${PROJECT_ID}/members`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId: ENGINEER_ID,
        projectRole: 'Principal Architect',
        allocationPercentage: 30,
        startDate: '2026-11-15',
        endDate: '2026-12-15',
        force_allocate: true,
      }),
    });
    assert.equal(forceRes.status, 201);
    const forceBody = await forceRes.json();
    assert.equal(forceBody.schedule.isOverAllocated, true);

    // Cleanup temporary schedule
    await fetch(`${API_BASE}/projects/${PROJECT_ID}/members/${forceBody.schedule.id}`, {
      method: 'DELETE',
    });
  });

  // =========================================================================
  // EPIC 5 / UC-07 & UC-08: Payroll DRAFT -> 404 Payslip -> APPROVE -> 409 Lock -> Encrypted PDF
  // =========================================================================
  await runStep('UC-07 & UC-08: DRAFT blocks download (404) -> APPROVE locks period (409 on rerun) -> Encrypted PDF (200)', async () => {
    const testYear = 2030 + Math.floor(Math.random() * 50);
    const testMonth = 1 + Math.floor(Math.random() * 12);

    // 1. Run payroll batch -> creates DRAFT slips with AES-256 encrypted fields
    const runRes = await fetch(`${API_BASE}/payroll/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-id': ADMIN_ID },
      body: JSON.stringify({ month: testMonth, year: testYear }),
    });
    assert.equal(runRes.status, 201);
    const runBody = await runRes.json();
    assert.ok(runBody.generatedCount >= 5);
    assert.ok(
      runBody.data[0].encryptedNetSalary?.startsWith('aes256gcm:'),
      'net_salary must be encrypted with AES-256-GCM',
    );

    // 2. Downloading DRAFT payslip -> HTTP 404 ERR_PAYSLIP_NOT_PUBLISHED
    const draftPdfRes = await fetch(
      `${API_BASE}/payroll/my-payslip/download?userId=${ADMIN_ID}&month=${testMonth}&year=${testYear}`,
    );
    assert.equal(draftPdfRes.status, 404);

    // 3. Approve & Lock period -> DRAFT -> APPROVED
    const approveRes = await fetch(`${API_BASE}/payroll/approve`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-id': ADMIN_ID },
      body: JSON.stringify({ month: testMonth, year: testYear }),
    });
    assert.equal(approveRes.status, 200);

    // 4. Attempting to re-run locked period -> HTTP 409 ERR_PAYROLL_LOCKED
    const lockedRes = await fetch(`${API_BASE}/payroll/run`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-user-id': ADMIN_ID },
      body: JSON.stringify({ month: testMonth, year: testYear }),
    });
    assert.equal(lockedRes.status, 409);
    const lockedBody = await lockedRes.json();
    assert.equal(lockedBody.errorCode, 'ERR_PAYROLL_LOCKED');

    // 5. Downloading published APPROVED payslip -> HTTP 200 valid encrypted PDF
    const pdfRes = await fetch(
      `${API_BASE}/payroll/my-payslip/download?userId=${ADMIN_ID}&month=${testMonth}&year=${testYear}`,
    );
    assert.equal(pdfRes.status, 200);
    assert.equal(pdfRes.headers.get('content-type'), 'application/pdf');
    const pdfBuffer = Buffer.from(await pdfRes.arrayBuffer());
    assert.equal(pdfBuffer.subarray(0, 5).toString('ascii'), '%PDF-');
    assert.ok(pdfBuffer.toString('latin1').includes('/Encrypt'));
  });

  // =========================================================================
  // SRS Ch.4: Immutable Audit Logs Verification
  // =========================================================================
  await runStep('SRS Ch.4 Auditability: [GET] /api/v1/admin/audit-logs captures immutable security & HR events', async () => {
    const res = await fetch(`${API_BASE}/admin/audit-logs?limit=20`, {
      headers: { 'x-user-id': ADMIN_ID },
    });
    assert.equal(res.status, 200);
    const logs = await res.json();
    assert.ok(Array.isArray(logs) && logs.length >= 5, 'should record immutable audit logs');
  });

  // =========================================================================
  // FRONTEND ROUTES VERIFICATION (All 12 Pages)
  // =========================================================================
  const frontendRoutes = [
    '/',
    '/login',
    '/hr/employees',
    '/profile',
    '/attendance',
    '/kiosk',
    '/admin/devices',
    '/admin/wifi',
    '/devices/activate',
    '/manager/approvals',
    '/schedule',
    '/hr/payroll',
  ];

  for (const route of frontendRoutes) {
    await runStep(`Frontend Page [GET] ${FE_BASE}${route} renders HTTP 200`, async () => {
      const res = await fetch(`${FE_BASE}${route}`);
      assert.equal(res.status, 200);
      const html = await res.text();
      assert.ok(html.includes('MEGA'), `Page ${route} should render MEGA HRIS application`);
    });
  }

  console.log('\n====================================================================');
  console.log(`🎯 SRS v2.0 E2E SUMMARY: ${passed} passed, ${failed} failed`);
  console.log('====================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

main();
