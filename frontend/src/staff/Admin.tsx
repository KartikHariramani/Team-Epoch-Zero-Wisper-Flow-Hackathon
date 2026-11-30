import React, { useState } from 'react';
import { Copy, Download } from 'lucide-react';
import { api } from '../services/api';
import { usePolling } from '../hooks/usePolling';
import { Snapshot, Staff, StaffRole } from '../types';
import { ConfirmDialog, useToast } from '../components/ui';
import { Field, Modal } from './common';

type Sub = 'report' | 'doctors' | 'departments' | 'staff' | 'audit';
const today = () => new Date().toLocaleDateString('en-CA');

export const AdminPanel: React.FC<{ snap: Snapshot | null; refresh: () => Promise<void>; selfId: string }> = ({ snap, refresh, selfId }) => {
  const toast = useToast();
  const [sub, setSub] = useState<Sub>('report');
  const [date, setDate] = useState(today());
  const [secret, setSecret] = useState<{ title: string; value: string } | null>(null);
  const [confirm, setConfirm] = useState<{ title: string; body: string; run: () => Promise<unknown> } | null>(null);
  const report = usePolling(() => (sub === 'report' ? api.adminReport(date) : Promise.resolve(null)), 15000, sub === 'report', [sub, date]);
  const doctors = usePolling(() => (sub === 'doctors' || sub === 'staff' ? api.adminDoctors() : Promise.resolve(null)), 10000, sub === 'doctors' || sub === 'staff', [sub]);
  const staff = usePolling(() => (sub === 'staff' ? api.adminStaff() : Promise.resolve(null)), 10000, sub === 'staff', [sub]);
  const audit = usePolling(() => (sub === 'audit' ? api.adminAudit(200) : Promise.resolve(null)), 8000, sub === 'audit', [sub]);

  const [nd, setNd] = useState({ name: '', departmentId: '', roomLabel: '', avg: '6' });
  const [ndept, setNdept] = useState({ name: '', prefix: '', description: '' });
  const [ns, setNs] = useState({ username: '', displayName: '', role: 'RECEPTION' as StaffRole, doctorId: '' });
  const depts = snap?.departments || [];
  const doctorList = doctors.data?.doctors || [];

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    try { await fn(); toast.push('success', ok); await refresh(); report.refresh(); doctors.refresh(); staff.refresh(); }
    catch (e) { toast.push('error', e instanceof Error ? e.message : 'Failed.'); }
  };
  const tabs: [Sub, string][] = [['report', 'Daily report'], ['doctors', 'Doctors'], ['departments', 'Departments'], ['staff', 'Staff accounts'], ['audit', 'Audit log']];
  const num = (v: number | null) => (v === null ? '—' : v);

  return (
    <div className="flex flex-col gap-5">
      <div role="tablist" className="flex flex-wrap gap-2">{tabs.map(([k, l]) => (
        <button key={k} role="tab" aria-selected={sub === k} onClick={() => setSub(k)} className={`min-h-[40px] rounded-full border border-ink/30 px-4 text-sm font-semibold ${sub === k ? 'bg-ink text-cream' : 'hover:bg-ink/5'}`}>{l}</button>))}
      </div>

      {sub === 'report' && (
        <div className="card p-5">
          <div className="mb-5 rounded-2xl border border-ink/10 bg-cream-paper p-4">
            <h3 className="font-bold">Start calling patients</h3>
            <p className="mt-1 text-sm text-muted">Calling is done from a Doctor sign-in. First add a doctor profile, then create a Doctor staff account linked to it. Sign in at the staff screen with that account to call, recall, skip, and complete visits.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="btn-outline min-h-[40px] px-3" onClick={() => setSub('doctors')}>1. Add doctor profile</button>
              <button type="button" className="btn-outline min-h-[40px] px-3" onClick={() => setSub('staff')}>2. Create Doctor sign-in</button>
            </div>
          </div>
          <div className="mb-4 flex flex-wrap items-end gap-3">
            <Field label="Date"><input type="date" className="field" value={date} max={today()} onChange={(e) => setDate(e.target.value)} /></Field>
            <button className="btn-outline" onClick={() => void api.downloadReportCsv(date).catch((e) => toast.push('error', e.message))}><Download className="h-4 w-4" />Download CSV</button>
          </div>
          {report.data && <>
            <p className="mb-4 text-sm">Registered <b>{report.data.totals.registered}</b> · Completed <b>{report.data.totals.completed}</b> · Cancelled <b>{report.data.totals.cancelled}</b> · No-show <b>{report.data.totals.noShow}</b> · Still open <b>{report.data.totals.stillOpen}</b></p>
            <div className="scroll-x"><table className="w-full min-w-[640px] text-left text-sm">
              <thead><tr className="eyebrow border-b border-cream-line">{['Doctor', 'Registered', 'Completed', 'Cancelled', 'No-show', 'Emergency', 'Avg wait (min)', 'Avg consult (min)'].map((h) => <th key={h} className="py-2 pr-3">{h}</th>)}</tr></thead>
              <tbody>{report.data.doctors.map((d) => <tr key={d.doctorId} className="border-b border-cream-line/60"><td className="py-2 pr-3 font-semibold">{d.doctorName}</td><td>{d.registered}</td><td>{d.completed}</td><td>{d.cancelled}</td><td>{d.noShow}</td><td>{d.emergency}</td><td>{num(d.avgWaitMinutes)}</td><td>{num(d.avgConsultMinutes)}</td></tr>)}</tbody>
            </table></div>
            {report.data.doctors.length === 0 && <p className="py-6 text-center text-muted">No activity recorded for this date. Reports keep no patient names.</p>}
          </>}
        </div>
      )}

      {sub === 'doctors' && (
        <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
          <form className="card grid h-fit gap-3 p-5" onSubmit={(e) => { e.preventDefault(); void run(() => api.adminCreateDoctor({ name: nd.name, departmentId: nd.departmentId || depts[0]?.id, roomLabel: nd.roomLabel || 'Room', averageConsultationMinutes: Number(nd.avg) || 6 }), 'Doctor added').then(() => setNd({ ...nd, name: '', roomLabel: '' })); }}>
            <h3 className="text-lg font-bold">Add doctor</h3>
            <Field label="Name"><input className="field" required value={nd.name} onChange={(e) => setNd({ ...nd, name: e.target.value })} /></Field>
            <Field label="Department"><select className="field" value={nd.departmentId || depts[0]?.id} onChange={(e) => setNd({ ...nd, departmentId: e.target.value })}>{depts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></Field>
            <Field label="Room label"><input className="field" placeholder="Room 3" value={nd.roomLabel} onChange={(e) => setNd({ ...nd, roomLabel: e.target.value })} /></Field>
            <Field label="Typical consultation (minutes)" hint="Used until real timings are learned during the day."><input className="field" type="number" min={2} max={60} value={nd.avg} onChange={(e) => setNd({ ...nd, avg: e.target.value })} /></Field>
            <button className="btn-primary">Add doctor</button>
          </form>
          <div className="card p-5"><ul className="divide-y divide-cream-line">{doctorList.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><span><b>{d.name}</b> <span className="text-sm text-muted">{d.roomLabel} · {depts.find((x) => x.id === d.departmentId)?.name} · {d.averageConsultationMinutes} min{d.isActive ? '' : ' · inactive'}</span></span>
              <button className="btn-outline min-h-[38px] px-3" onClick={() => void run(() => api.adminUpdateDoctor(d.id, { isActive: !d.isActive }), d.isActive ? 'Doctor deactivated' : 'Doctor reactivated')}>{d.isActive ? 'Deactivate' : 'Reactivate'}</button></li>))}
            {doctorList.length === 0 && <li className="py-6 text-center text-muted">No doctors yet. Add one to start issuing tokens.</li>}</ul></div>
        </div>
      )}

      {sub === 'departments' && (
        <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
          <form className="card grid h-fit gap-3 p-5" onSubmit={(e) => { e.preventDefault(); void run(() => api.adminCreateDepartment({ name: ndept.name, tokenPrefix: ndept.prefix, description: ndept.description }), 'Department added').then(() => setNdept({ name: '', prefix: '', description: '' })); }}>
            <h3 className="text-lg font-bold">Add department</h3>
            <Field label="Name"><input className="field" required value={ndept.name} onChange={(e) => setNdept({ ...ndept, name: e.target.value })} /></Field>
            <Field label="Token letter(s)" hint="Tokens look like O-001. Must be unique; cannot be changed later."><input className="field uppercase" required maxLength={3} value={ndept.prefix} onChange={(e) => setNdept({ ...ndept, prefix: e.target.value.replace(/[^a-zA-Z]/g, '') })} /></Field>
            <Field label="Description"><input className="field" value={ndept.description} onChange={(e) => setNdept({ ...ndept, description: e.target.value })} /></Field>
            <button className="btn-primary">Add department</button>
          </form>
          <div className="card p-5"><ul className="divide-y divide-cream-line">{depts.map((d) => <li key={d.id} className="py-3"><b>{d.name}</b> <span className="rounded-full bg-ink px-2 py-0.5 text-xs text-cream">{d.tokenPrefix}-</span> <span className="text-sm text-muted">{d.description}</span></li>)}</ul></div>
        </div>
      )}

      {sub === 'staff' && (
        <div className="grid gap-5 lg:grid-cols-[360px_1fr]">
          <form className="card grid h-fit gap-3 p-5" onSubmit={(e) => { e.preventDefault(); void (async () => { try { const r = await api.adminCreateStaff({ ...ns, doctorId: ns.role === 'DOCTOR' ? ns.doctorId || doctorList[0]?.id : undefined }); setSecret({ title: `Temporary password for ${r.staff.username}`, value: r.temporaryPassword }); setNs({ ...ns, username: '', displayName: '' }); staff.refresh(); } catch (er) { toast.push('error', er instanceof Error ? er.message : 'Failed.'); } })(); }}>
            <h3 className="text-lg font-bold">Add staff account</h3>
            <Field label="Username" hint="Letters, digits, dot, dash, underscore."><input className="field" required value={ns.username} onChange={(e) => setNs({ ...ns, username: e.target.value })} autoCapitalize="none" /></Field>
            <Field label="Full name"><input className="field" value={ns.displayName} onChange={(e) => setNs({ ...ns, displayName: e.target.value })} /></Field>
            <Field label="Role"><select className="field" value={ns.role} onChange={(e) => setNs({ ...ns, role: e.target.value as StaffRole })}><option value="RECEPTION">Reception</option><option value="DOCTOR">Doctor</option><option value="ADMIN">Admin</option></select></Field>
            {ns.role === 'DOCTOR' && <Field label="Doctor profile"><select className="field" value={ns.doctorId || doctorList[0]?.id} onChange={(e) => setNs({ ...ns, doctorId: e.target.value })}>{doctorList.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></Field>}
            <button className="btn-primary">Create account</button>
          </form>
          <div className="card p-5"><ul className="divide-y divide-cream-line">{(staff.data?.staff || []).map((s: Staff) => (
            <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><span><b>{s.username}</b> <span className="text-sm text-muted">{s.displayName} · {s.role}{s.isActive ? '' : ' · inactive'}{s.lastLoginAt ? ` · last in ${new Date(s.lastLoginAt).toLocaleString()}` : ''}</span></span>
              <span className="flex gap-2">
                <button className="btn-outline min-h-[38px] px-3" onClick={() => setConfirm({ title: `Reset password for ${s.username}?`, body: 'They will be signed out and must use a new temporary password.', run: async () => { const r = await api.adminResetPassword(s.id); setSecret({ title: `Temporary password for ${s.username}`, value: r.temporaryPassword }); } })}>Reset password</button>
                {s.id !== selfId && <button className="btn-outline min-h-[38px] px-3" onClick={() => void run(() => api.adminSetStaffActive(s.id, !s.isActive), s.isActive ? 'Account deactivated' : 'Account reactivated')}>{s.isActive ? 'Deactivate' : 'Reactivate'}</button>}
              </span></li>))}</ul></div>
        </div>
      )}

      {sub === 'audit' && (
        <div className="card p-5"><p className="mb-3 text-sm text-muted">Newest first. Every sign-in and queue action by staff is recorded here.</p>
          <div className="scroll-x"><table className="w-full min-w-[640px] text-left text-sm"><thead><tr className="eyebrow border-b border-cream-line"><th className="py-2 pr-3">Time</th><th className="pr-3">Who</th><th className="pr-3">Action</th><th>Target / details</th></tr></thead>
            <tbody>{(audit.data?.entries || []).map((e, i) => <tr key={i} className="border-b border-cream-line/60 align-top"><td className="whitespace-nowrap py-2 pr-3">{new Date(e.at).toLocaleString()}</td><td className="pr-3">{e.actor} <span className="text-xs text-muted">{e.role}</span></td><td className="pr-3 font-semibold">{e.action}</td><td className="text-muted">{e.target || ''} {e.details ? JSON.stringify(e.details) : ''}</td></tr>)}</tbody></table></div>
        </div>
      )}

      <Modal open={Boolean(secret)} onClose={() => setSecret(null)} title={secret?.title || ''}>
        <p className="font-mono text-2xl font-bold tracking-wide">{secret?.value}</p>
        <p className="mt-3 text-sm text-muted">Shown only once. Share it privately; the user must change it at first sign-in.</p>
        <div className="mt-4 flex gap-2"><button className="btn-primary flex-1" onClick={() => { void navigator.clipboard?.writeText(secret!.value); toast.push('info', 'Copied'); }}><Copy className="h-4 w-4" />Copy</button><button className="btn-outline" onClick={() => setSecret(null)}>Done</button></div>
      </Modal>
      <ConfirmDialog open={Boolean(confirm)} title={confirm?.title || ''} body={confirm?.body || ''} confirmLabel="Confirm" cancelLabel="Cancel"
        onConfirm={() => { const c = confirm!; setConfirm(null); void c.run().catch((e) => toast.push('error', e.message)); }} onCancel={() => setConfirm(null)} />
    </div>
  );
};
