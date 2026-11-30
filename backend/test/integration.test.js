/* End-to-end tests against the compiled server (run `npm run build` first). */
const fs = require('fs'); const os = require('os'); const path = require('path'); const assert = require('assert');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mediflow-'));
process.env.DB_PATH = path.join(dir, 'mediflow.json');
process.env.SEED_DEMO = 'true';
const crypto = require('crypto');
const TEST_STAFF_PASSWORD = 'Test_' + crypto.randomBytes(12).toString('hex') + 'A1!';
process.env.STAFF_PASSWORD = TEST_STAFF_PASSWORD;
process.env.DEMO_PASSWORD = TEST_STAFF_PASSWORD;
process.env.SELF_REGISTER_PER_HOUR_PER_IP = '1000';
process.env.HOSPITAL_TZ = 'Asia/Kolkata';

const { start } = require('../dist/server');
const { db, todayString, PersistentDatabase } = require('../dist/database/db');
const { resetAllLimits } = require('../dist/security/http');

let base; let passed = 0; const failures = [];
async function call(method, url, { body, token, headers } = {}) {
  const res = await fetch(base + url, {
    method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(headers || {}) },
    body: body ? JSON.stringify(body) : undefined
  });
  let json = null; try { json = await res.json(); } catch { /* csv etc. */ }
  return { status: res.status, json, res };
}
async function test(name, fn) {
  try { await fn(); passed++; console.log('  ok  ', name); } catch (e) { failures.push(name); console.log('  FAIL', name, '\n      ', e.message); }
}
const login = async (u, p = TEST_STAFF_PASSWORD) => (await call('POST', '/api/auth/login', { body: { username: u, password: p } })).json;

(async () => {
  const server = start(0); base = `http://127.0.0.1:${server.address().port}`;
  let rec, drA, drB, admin;

  await test('health responds without patient data', async () => {
    const r = await call('GET', '/api/health'); assert.equal(r.status, 200); assert.equal(r.json.status, 'healthy');
    assert.ok(!JSON.stringify(r.json).includes('Token'));
  });

  await test('login: wrong password rejected, lockout after repeated failures', async () => {
    const wrongAttempt = 'wrong_' + Math.random(); // safe-test
    for (let i = 0; i < 5; i++) assert.equal((await call('POST', '/api/auth/login', { body: { username: 'ghost', password: wrongAttempt } })).status, 401);
    const locked = await call('POST', '/api/auth/login', { body: { username: 'ghost', password: wrongAttempt } });
    assert.equal(locked.status, 429); assert.ok(locked.res.headers.get('retry-after'));
    resetAllLimits();
  });

  await test('login: valid staff get sessions with the right role', async () => {
    rec = await login('reception'); drA = await login('dr.sharma'); drB = await login('dr.verma'); admin = await login('admin');
    assert.equal(rec.staff.role, 'RECEPTION'); assert.equal(drA.staff.doctorId, 'doc-1'); assert.equal(admin.staff.role, 'ADMIN');
  });

  await test('staff endpoints require authentication and the right role', async () => {
    assert.equal((await call('GET', '/api/staff/snapshot')).status, 401);
    assert.equal((await call('GET', '/api/staff/snapshot', { token: 'garbage.token' })).status, 401);
    assert.equal((await call('POST', '/api/staff/register', { token: drA.token, body: { patientName: 'Test' } })).status, 403);
    assert.equal((await call('GET', '/api/admin/audit', { token: rec.token })).status, 403);
    // Reception needs doctorId when calling doctor action; without it, 400 Bad Request
    assert.equal((await call('POST', '/api/staff/doctor/call-next', { token: rec.token, body: {} })).status, 400);
  });

  await test('old open endpoints are gone (no anonymous patient list)', async () => {
    assert.equal((await call('GET', '/api/queue/list')).status, 404);
    assert.equal((await call('GET', '/api/queue/status')).status, 404);
    assert.equal((await call('POST', '/api/doctor/call-next', { body: {} })).status, 404);
  });

  let t1, pin1;
  await test('reception registers a walk-in: per-department daily token + one-time PIN', async () => {
    const r = await call('POST', '/api/staff/register', { token: rec.token, body: { patientName: 'Ramesh Kumar', phoneNumber: '9876543210', departmentId: 'dept-gen-opd', doctorId: 'doc-1', language: 'hi' } });
    assert.equal(r.status, 201); t1 = r.json.token; pin1 = r.json.pin;
    assert.match(t1.tokenNumber, /^G-\d{3}$/); assert.match(pin1, /^\d{4}$/); assert.equal(t1.pinHash, undefined);
    assert.equal(r.json.status.patientsAhead, 0);
  });

  await test('input validation: bad names/phones and unexplained priority are refused', async () => {
    assert.equal((await call('POST', '/api/staff/register', { token: rec.token, body: { patientName: 'A' } })).status, 400);
    assert.equal((await call('POST', '/api/staff/register', { token: rec.token, body: { patientName: 'Valid Name', phoneNumber: 'abc' } })).json.error.code, 'INVALID_PHONE');
    assert.equal((await call('POST', '/api/staff/register', { token: rec.token, body: { patientName: 'Valid Name', priority: 'EMERGENCY' } })).json.error.code, 'PRIORITY_REASON_REQUIRED');
    assert.equal((await call('POST', '/api/queue/register', { body: { patientName: 'Sneaky', priority: 'EMERGENCY' } })).status, 201); // priority silently ignored for self-service
    const t = db.getState().tokens.find((x) => x.patientName === 'Sneaky'); assert.equal(t.priority, 'NORMAL');
  });

  await test('duplicate active token for the same phone is refused', async () => {
    const r = await call('POST', '/api/queue/register', { body: { patientName: 'Ramesh Again', phoneNumber: '9876543210' } });
    assert.equal(r.status, 409); assert.equal(r.json.error.code, 'DUPLICATE_ACTIVE_TOKEN'); assert.ok(!JSON.stringify(r.json).includes(t1.tokenNumber));
  });

  await test('patient needs token + PIN; wrong PIN is generic and locks after 6 tries', async () => {
    assert.equal((await call('GET', '/api/queue/me')).status, 401);
    const bad = await call('GET', '/api/queue/me', { headers: { 'X-Token-Number': t1.tokenNumber, 'X-Token-Pin': '0000' === pin1 ? '1111' : '0000' } });
    assert.equal(bad.status, 401);
    const unknown = await call('GET', '/api/queue/me', { headers: { 'X-Token-Number': 'Z-999', 'X-Token-Pin': '1234' } });
    assert.equal(unknown.json.error.code, bad.json.error.code); // same error: cannot probe which tokens exist
    const ok = await call('GET', '/api/queue/me', { headers: { 'X-Token-Number': t1.tokenNumber, 'X-Token-Pin': pin1 } });
    assert.equal(ok.status, 200); assert.equal(ok.json.token.patientName, 'Ramesh Kumar');
  });

  await test('PIN brute force is rate limited', async () => {
    const tn = db.getState().tokens.find((x) => x.patientName === 'Sneaky').tokenNumber;
    let last; for (let i = 0; i < 8; i++) last = await call('GET', '/api/queue/me', { headers: { 'X-Token-Number': tn, 'X-Token-Pin': String(1000 + i) } });
    assert.equal(last.status, 429);
    resetAllLimits();
  });

  await test('public board shows token numbers but never names or phones', async () => {
    const r = await call('GET', '/api/public/board'); const s = JSON.stringify(r.json);
    assert.ok(r.json.doctors.length >= 2);
    for (const secret of ['Ramesh', 'Sneaky', '9876543210', 'pin']) assert.ok(!s.includes(secret), `board leaked ${secret}`);
  });

  let a2, a3, em, b1;
  await test('queues are per doctor; emergency jumps ahead; wait estimate uses that doctor only', async () => {
    const reg = async (name, extra = {}) => (await call('POST', '/api/staff/register', { token: rec.token, body: { patientName: name, departmentId: 'dept-gen-opd', ...extra } })).json;
    a2 = await reg('Sunita Patil', { doctorId: 'doc-1' }); a3 = await reg('Mohan Rao', { doctorId: 'doc-1' }); b1 = await reg('Asha Verma', { doctorId: 'doc-2' });
    assert.equal(a3.status.patientsAhead, 2); assert.equal(b1.status.patientsAhead, 1, 'doc-2 only has the earlier self-registered patient ahead');
    em = await reg('Emergency Case', { doctorId: 'doc-1', priority: 'EMERGENCY', priorityReason: 'chest pain' });
    assert.equal(em.status.patientsAhead, 0, 'emergency should be first in line');
    const me = await call('GET', '/api/queue/me', { headers: { 'X-Token-Number': t1.tokenNumber, 'X-Token-Pin': pin1 } });
    assert.equal(me.json.patientsAhead, 1); // only the emergency is ahead now
  });

  await test('auto-assignment balances load across doctors when no doctor is chosen', async () => {
    const r = await call('POST', '/api/staff/register', { token: rec.token, body: { patientName: 'Balanced Patient', departmentId: 'dept-gen-opd' } });
    assert.equal(r.json.token.doctorId, 'doc-2'); // doc-1 has 4 queued, doc-2 has 1
  });

  await test('doctor workflow: call -> cannot double-call -> start -> complete (+call next)', async () => {
    let r = await call('POST', '/api/staff/doctor/call-next', { token: drA.token, body: {} });
    assert.equal(r.json.calledToken.tokenNumber, em.token.tokenNumber);
    r = await call('POST', '/api/staff/doctor/call-next', { token: drA.token, body: {} }); assert.equal(r.json.error.code, 'PATIENT_ALREADY_CALLED');
    r = await call('POST', '/api/staff/doctor/start', { token: drA.token, body: { tokenNumber: em.token.tokenNumber } }); assert.equal(r.json.token.status, 'IN_CONSULTATION');
    r = await call('POST', '/api/staff/doctor/call-next', { token: drA.token, body: {} }); assert.equal(r.json.error.code, 'CONSULTATION_IN_PROGRESS');
    r = await call('POST', '/api/staff/doctor/complete', { token: drA.token, body: { tokenNumber: em.token.tokenNumber, callNext: true } });
    assert.equal(r.json.token.status, 'COMPLETED'); assert.equal(r.json.calledToken.tokenNumber, t1.tokenNumber);
  });

  await test("a doctor cannot act on another doctor's patient", async () => {
    const r = await call('POST', '/api/staff/doctor/start', { token: drB.token, body: { tokenNumber: t1.tokenNumber } });
    assert.equal(r.status, 403); assert.equal(r.json.error.code, 'NOT_YOUR_PATIENT');
    const snap = await call('GET', '/api/staff/snapshot', { token: drB.token });
    assert.ok(snap.json.tokens.every((t) => t.doctorId === 'doc-2'), 'doctor B should only see their own queue');
    assert.ok(snap.json.tokens.every((t) => t.phoneNumber === undefined), 'doctors do not see phone numbers');
  });

  await test('patient sees CALLED state with callCount, then recall bumps it for re-announcement', async () => {
    const h = { 'X-Token-Number': t1.tokenNumber, 'X-Token-Pin': pin1 };
    let me = await call('GET', '/api/queue/me', { headers: h }); assert.equal(me.json.status, 'CALLED'); assert.equal(me.json.callCount, 1); assert.equal(me.json.roomLabel, 'Room 1');
    await call('POST', '/api/staff/doctor/recall', { token: drA.token, body: { tokenNumber: t1.tokenNumber } });
    me = await call('GET', '/api/queue/me', { headers: h }); assert.equal(me.json.callCount, 2);
  });

  await test('no-show then re-queue puts the patient at the back of their priority class', async () => {
    await call('POST', '/api/staff/doctor/no-show', { token: drA.token, body: { tokenNumber: t1.tokenNumber } });
    const r = await call('POST', '/api/staff/tokens/requeue', { token: rec.token, body: { tokenNumber: t1.tokenNumber } });
    assert.equal(r.json.token.status, 'WAITING');
    const me = await call('GET', '/api/queue/me', { headers: { 'X-Token-Number': t1.tokenNumber, 'X-Token-Pin': pin1 } });
    assert.ok(me.json.patientsAhead >= 2, 'requeued patient should now be behind the others');
  });

  await test('doctor on break cannot call; patients see the break; transfer works within department', async () => {
    await call('POST', '/api/staff/doctor/availability', { token: drB.token, body: { isAvailable: false, reason: 'Lunch' } });
    assert.equal((await call('POST', '/api/staff/doctor/call-next', { token: drB.token, body: {} })).json.error.code, 'DOCTOR_UNAVAILABLE');
    const bd = (await call('GET', '/api/public/board')).json.doctors.find((d) => d.doctorId === 'doc-2'); assert.equal(bd.isAvailable, false); assert.equal(bd.breakReason, 'Lunch');
    const tr = await call('POST', '/api/staff/tokens/transfer', { token: rec.token, body: { tokenNumber: a3.token.tokenNumber, doctorId: 'doc-2' } }); assert.equal(tr.json.token.doctorId, 'doc-2');
    await call('POST', '/api/staff/doctor/availability', { token: drB.token, body: { isAvailable: true } });
  });

  await test('patient can release a waiting token; reception can reissue a lost PIN', async () => {
    const reissued = await call('POST', '/api/staff/tokens/reissue-pin', { token: rec.token, body: { tokenNumber: t1.tokenNumber } });
    assert.match(reissued.json.pin, /^\d{4}$/);
    assert.equal((await call('GET', '/api/queue/me', { headers: { 'X-Token-Number': t1.tokenNumber, 'X-Token-Pin': pin1 === reissued.json.pin ? '9999' : pin1 } })).status, 401, 'old PIN must stop working');
    const rel = await call('POST', '/api/queue/cancel', { headers: { 'X-Token-Number': t1.tokenNumber, 'X-Token-Pin': reissued.json.pin } });
    assert.equal(rel.status, 200);
    const again = await call('POST', '/api/queue/cancel', { headers: { 'X-Token-Number': t1.tokenNumber, 'X-Token-Pin': reissued.json.pin } });
    assert.equal(again.status, 409);
  });

  await test('voice: identity comes from token+PIN only; spoken token numbers cannot expose others', async () => {
    const reg = await call('POST', '/api/voice/interact', { body: { text: 'mujhe doctor se milna hai', language: 'hi' } });
    assert.equal(reg.json.data.needName, true);
    const named = await call('POST', '/api/voice/interact', { body: { text: 'my name is Kavita I want to see doctor', language: 'en' } });
    assert.equal(named.json.intent, 'REGISTER_PATIENT'); assert.ok(named.json.data.pin); assert.ok(named.json.responseText.includes('PIN'));
    const mine = named.json.data.token.tokenNumber;
    const anon = await call('POST', '/api/voice/interact', { body: { text: 'when is my turn', language: 'en' } }); assert.equal(anon.json.data.needToken, true);
    const spoof = await call('POST', '/api/voice/interact', { body: { text: `token number ${em.token.tokenNumber} when is my turn`, language: 'en' } });
    assert.equal(spoof.json.data.needToken, true); assert.ok(!spoof.json.responseText.includes('Emergency'));
    const wait = await call('POST', '/api/voice/interact', { body: { text: 'when is my turn', language: 'en', tokenNumber: mine, pin: named.json.data.pin } });
    assert.ok(wait.json.responseText.includes(mine)); assert.ok(/minutes|next/.test(wait.json.responseText));
    const dup = await call('POST', '/api/voice/interact', { body: { text: 'my name is Kavita new patient', language: 'en', tokenNumber: mine, pin: named.json.data.pin } });
    assert.ok(dup.json.responseText.includes('already have')); // no second token
  });

  await test('admin: temp password forces change; deactivation revokes live sessions; last admin protected', async () => {
    const c = await call('POST', '/api/admin/staff', { token: admin.token, body: { username: 'new.recep', role: 'RECEPTION', displayName: 'New Recep' } });
    assert.equal(c.status, 201); const temp = c.json.temporaryPassword;
    const s = await login('new.recep', temp); assert.equal(s.staff.mustChangePassword, true);
    assert.equal((await call('GET', '/api/staff/snapshot', { token: s.token })).json.error.code, 'PASSWORD_CHANGE_REQUIRED');
    assert.equal((await call('POST', '/api/auth/change-password', { token: s.token, body: { currentPassword: temp, newPassword: 'short' } })).json.error.code, 'WEAK_PASSWORD');
    const nextStrongPass = 'Next_' + crypto.randomBytes(8).toString('hex') + '9!'; // safe-test
    const ch = await call('POST', '/api/auth/change-password', { token: s.token, body: { currentPassword: temp, newPassword: nextStrongPass } });
    assert.equal(ch.status, 200);
    assert.equal((await call('GET', '/api/staff/snapshot', { token: s.token })).status, 401, 'old session dies after password change');
    assert.equal((await call('GET', '/api/staff/snapshot', { token: ch.json.token })).status, 200);
    await call('PATCH', `/api/admin/staff/${c.json.staff.id}`, { token: admin.token, body: { isActive: false } });
    assert.equal((await call('GET', '/api/staff/snapshot', { token: ch.json.token })).status, 401, 'deactivated user is signed out at once');
    assert.equal((await call('PATCH', `/api/admin/staff/${admin.staff.id}`, { token: admin.token, body: { isActive: false } })).status, 409);
  });

  await test('audit trail records staff actions; report + CSV work', async () => {
    const a = await call('GET', '/api/admin/audit', { token: admin.token });
    const actions = new Set(a.json.entries.map((e) => e.action));
    for (const x of ['LOGIN', 'LOGIN_FAILED', 'TOKEN_REGISTERED', 'PATIENT_CALLED', 'CONSULTATION_COMPLETED', 'PATIENT_NO_SHOW', 'TOKEN_TRANSFERRED', 'PIN_REISSUED']) assert.ok(actions.has(x), `missing audit ${x}`);
    const rep = await call('GET', '/api/admin/report', { token: admin.token }); assert.ok(rep.json.totals.registered >= 6); assert.ok(rep.json.doctors.find((d) => d.completed >= 1));
    const csv = await call('GET', '/api/admin/report?format=csv', { token: admin.token }); assert.match(csv.res.headers.get('content-type'), /text\/csv/);
  });

  await test('security headers present and malformed JSON is a clean 400', async () => {
    const r = await call('GET', '/api/health'); assert.ok(r.res.headers.get('content-security-policy')); assert.equal(r.res.headers.get('x-content-type-options'), 'nosniff');
    const bad = await fetch(base + '/api/voice/interact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{oops' }); assert.equal(bad.status, 400);
  });

  await test('daily rollover: yesterday expires, is archived WITHOUT personal data, and numbering restarts', async () => {
    const open = db.getState().tokens.filter((t) => ['WAITING', 'CALLED'].includes(t.status)).length; assert.ok(open > 0);
    const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
    for (const t of db.getState().tokens) t.queueDate = yesterday;
    const seq = db.getState().counters.tokenSequence; // pretend today's counters were yesterday's
    for (const k of Object.keys(seq)) { seq[k.replace(todayString(), yesterday)] = seq[k]; delete seq[k]; }
    db.getState().meta.lastRolloverDate = yesterday;
    assert.equal(db.rolloverIfNeeded(), true);
    assert.equal(db.getState().tokens.length, 0); assert.equal(db.getState().patients.length, 0);
    const archive = db.readArchive(yesterday); assert.ok(archive.length >= open);
    assert.ok(archive.some((r) => r.cancelReason === 'AUTO_EXPIRED_END_OF_DAY'));
    assert.ok(!JSON.stringify(archive).match(/Ramesh|Sunita|Kavita|9876543210/), 'archive must not contain personal data');
    const fresh = await call('POST', '/api/staff/register', { token: rec.token, body: { patientName: 'Next Day', departmentId: 'dept-gen-opd', doctorId: 'doc-1' } });
    assert.equal(fresh.json.token.tokenNumber, 'G-001');
    const rep = await call('GET', `/api/admin/report?date=${yesterday}`, { token: admin.token }); assert.ok(rep.json.totals.registered >= open);
  });

  await test('persistence: state survives restart; corrupt file is never silently replaced by demo data', async () => {
    db.flushSync();
    const reopened = new PersistentDatabase(process.env.DB_PATH);
    assert.ok(reopened.getState().tokens.some((t) => t.patientName === 'Next Day'));
    const f = path.join(dir, 'broken.json'); fs.writeFileSync(f, '{"tokens": [ {"half-written'); 
    assert.throws(() => new PersistentDatabase(f), /corrupt/i);
    fs.writeFileSync(f + '.bak', JSON.stringify(reopened.getState()));
    const recovered = new PersistentDatabase(f); assert.ok(recovered.getState().tokens.length >= 1, 'recovers from .bak');
  });

  server.close();
  console.log(`\n${passed} passed, ${failures.length} failed`);
  if (failures.length) { console.log('Failed:', failures.join(' | ')); process.exit(1); }
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
