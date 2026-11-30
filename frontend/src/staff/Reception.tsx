import React, { useEffect, useMemo, useRef, useState } from 'react';
import { BellRing, CheckCircle2, Loader2, PlayCircle, Printer, Search, UserPlus, UserX, Volume2, VolumeX } from 'lucide-react';
import { api } from '../services/api';
import { announceCall } from '../services/announce';
import { playSarvamSpeech } from '../services/sarvamSpeech';
import { playChime } from '../services/chime';
import { Priority, Snapshot, StaffToken, SupportedLanguage } from '../types';
import { ConfirmDialog, StatusBadge, useToast } from '../components/ui';
import { Field, Modal, PriorityBadge, fmtTime, waitLabel } from './common';

interface Slip { tokenNumber: string; pin: string; patientName: string; doctorName: string; room: string; department: string; ahead: number; minutes: number; hospital: string; time: string }

const SlipView: React.FC<{ slip: Slip }> = ({ slip }) => (
  <div className="slip text-center">
    <p className="text-sm font-semibold uppercase tracking-widest">{slip.hospital}</p>
    <p className="mt-1 text-xs text-muted">{slip.department} · {slip.time}</p>
    <p className="mt-4 text-sm font-semibold uppercase tracking-widest text-muted">Token</p>
    <p className="text-7xl font-extrabold leading-none tracking-tight">{slip.tokenNumber}</p>
    <p className="mt-4 text-lg font-bold">{slip.patientName}</p>
    <p className="text-sm">{slip.doctorName} · {slip.room}</p>
    <p className="mt-2 text-sm">{slip.ahead === 0 && slip.minutes <= 1 ? 'You are next' : `${slip.ahead} ahead · about ${slip.minutes} min`} <span className="text-muted">(estimate)</span></p>
    <div className="mx-auto mt-5 w-fit rounded-2xl border-2 border-dashed border-ink px-8 py-3">
      <p className="text-xs font-semibold uppercase tracking-widest text-muted">Secret PIN</p>
      <p className="font-mono text-5xl font-extrabold tracking-[0.35em]">{slip.pin}</p>
    </div>
    <p className="mt-4 text-xs text-muted">Keep this slip. Token + PIN open your queue status on any phone.<br />Public screens show token numbers only, never names.</p>
  </div>
);

export const Reception: React.FC<{ snap: Snapshot | null; refresh: () => Promise<void> }> = ({ snap, refresh }) => {
  const toast = useToast();
  const [form, setForm] = useState({ name: '', age: '', phone: '', language: 'hi' as SupportedLanguage, departmentId: '', doctorId: '', priority: 'NORMAL' as Priority, reason: '' });
  const [busy, setBusy] = useState(false);
  const [slip, setSlip] = useState<Slip | null>(null);
  const [q, setQ] = useState('');
  const [showAll, setShowAll] = useState(false);
  const [cancelTok, setCancelTok] = useState<StaffToken | null>(null);
  const [moveTok, setMoveTok] = useState<StaffToken | null>(null);
  const [prioTok, setPrioTok] = useState<StaffToken | null>(null);
  const [prio, setPrio] = useState<{ p: Priority; reason: string }>({ p: 'PRIORITY', reason: '' });
  const [breakDoc, setBreakDoc] = useState<string | null>(null);
  const [breakReason, setBreakReason] = useState('Lunch');
  const [voiceCallouts, setVoiceCallouts] = useState(false);
  const [completeToken, setCompleteToken] = useState<StaffToken | null>(null);
  const [diagnosisNote, setDiagnosisNote] = useState('');
  const [callNextAfterComplete, setCallNextAfterComplete] = useState(false);
  const seenCalls = useRef<Record<string, string> | null>(null);

  const depts = snap?.departments || [];
  const deptId = form.departmentId || depts[0]?.id || '';
  const deptDoctors = (snap?.doctors || []).filter((d) => d.departmentId === deptId);

  useEffect(() => {
    if (!snap) return;
    const current: Record<string, string> = {};
    for (const doctor of snap.doctors) {
      const active = doctor.active;
      const key = active?.status === 'CALLED' ? `${active.tokenNumber}#${active.callCount}` : '';
      current[doctor.id] = key;
      if (voiceCallouts && seenCalls.current && key && seenCalls.current[doctor.id] !== key) {
        announceCall(active!.tokenNumber, doctor.roomLabel, active!.callCount);
      }
    }
    seenCalls.current = current;
  }, [snap, voiceCallouts]);

  const toggleVoiceCallouts = () => {
    if (voiceCallouts) { setVoiceCallouts(false); return; }
    setVoiceCallouts(true);
    void playSarvamSpeech('Voice announcements enabled.', 'en')
      .catch(() => { setVoiceCallouts(false); toast.push('error', 'Voice announcements could not start. Check the speech service and try again.'); });
  };

  const run = async (fn: () => Promise<unknown>, ok?: string) => {
    try { await fn(); if (ok) toast.push('success', ok); } catch (e) { toast.push('error', e instanceof Error ? e.message : 'Something went wrong.'); }
    await refresh();
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true);
    try {
      const r = await api.staffRegister({
        patientName: form.name, phoneNumber: form.phone.trim() || undefined, age: form.age ? Number(form.age) : undefined, language: form.language,
        departmentId: deptId, doctorId: form.doctorId || undefined, priority: form.priority, priorityReason: form.priority === 'NORMAL' ? undefined : form.reason
      });
      const doc = snap?.doctors.find((d) => d.id === r.token.doctorId);
      setSlip({
        tokenNumber: r.token.tokenNumber, pin: r.pin, patientName: r.token.patientName, doctorName: r.token.doctorName, room: doc?.roomLabel || '',
        department: r.token.departmentName, ahead: r.status.patientsAhead, minutes: r.status.estimatedMinutes, hospital: snap?.hospitalName || '', time: new Date().toLocaleString()
      });
      setForm((f) => ({ ...f, name: '', age: '', phone: '', doctorId: '', priority: 'NORMAL', reason: '' }));
      await refresh();
    } catch (err) { toast.push('error', err instanceof Error ? err.message : 'Could not register.'); }
    finally { setBusy(false); }
  };

  const reissue = async (t: StaffToken) => {
    try {
      const r = await api.reissuePin(t.tokenNumber);
      const doc = snap?.doctors.find((d) => d.id === t.doctorId);
      setSlip({ tokenNumber: t.tokenNumber, pin: r.pin, patientName: t.patientName, doctorName: t.doctorName, room: doc?.roomLabel || '', department: t.departmentName, ahead: t.position ? t.position - 1 : 0, minutes: t.estimatedMinutes, hospital: snap?.hospitalName || '', time: new Date().toLocaleString() });
    } catch (err) { toast.push('error', err instanceof Error ? err.message : 'Could not reissue PIN.'); }
  };

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const order: Record<string, number> = { CALLED: 0, IN_CONSULTATION: 1, WAITING: 2, SKIPPED: 3, COMPLETED: 4, CANCELLED: 5 };
    return (snap?.tokens || [])
      .filter((t) => showAll || ['WAITING', 'CALLED', 'IN_CONSULTATION', 'SKIPPED'].includes(t.status))
      .filter((t) => !needle || t.tokenNumber.toLowerCase().includes(needle) || t.patientName.toLowerCase().includes(needle) || (t.phoneNumber || '').includes(needle))
      .sort((a, b) => order[a.status] - order[b.status] || a.doctorName.localeCompare(b.doctorName) || (a.position || 99) - (b.position || 99));
  }, [snap, q, showAll]);

  return (
    <div className="grid gap-6 xl:grid-cols-[380px_1fr]">
      <div className="flex items-center justify-between gap-3 xl:col-span-2">
        <p className="text-sm text-muted">Register patients and run every doctor queue from this desk.</p>
        <button type="button" className={voiceCallouts ? 'btn-accent' : 'btn-outline'} onClick={toggleVoiceCallouts} aria-pressed={voiceCallouts}>
          {voiceCallouts ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
          {voiceCallouts ? 'Voice callouts on' : 'Enable voice callouts'}
        </button>
      </div>
      <form onSubmit={submit} className="card h-fit p-5">
        <h2 className="mb-4 flex items-center gap-2 text-lg font-bold"><UserPlus className="h-5 w-5" />Register walk-in patient</h2>
        <div className="grid gap-3">
          <Field label="Patient name"><input className="field" required minLength={2} maxLength={80} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} autoFocus /></Field>
          <details className="rounded-xl border border-cream-line px-3 py-2">
            <summary className="cursor-pointer text-sm font-semibold">Optional details</summary>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Age"><input className="field" type="number" min={0} max={120} value={form.age} onChange={(e) => setForm({ ...form, age: e.target.value })} /></Field>
            <Field label="Patient speaks"><select className="field" value={form.language} onChange={(e) => setForm({ ...form, language: e.target.value as SupportedLanguage })}><option value="hi">हिन्दी</option><option value="mr">मराठी</option><option value="en">English</option></select></Field>
          </div>
          <Field label="Mobile (optional)" hint="Used only for call alerts if SMS is enabled."><input className="field" type="tel" inputMode="tel" maxLength={16} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></Field>
          </details>
          <Field label="Department"><select className="field" value={deptId} onChange={(e) => setForm({ ...form, departmentId: e.target.value, doctorId: '' })}>{depts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></Field>
          <Field label="Doctor"><select className="field" value={form.doctorId} onChange={(e) => setForm({ ...form, doctorId: e.target.value })}>
            <option value="">Auto — shortest queue</option>
            {deptDoctors.map((d) => <option key={d.id} value={d.id}>{d.name} · {d.roomLabel} · {d.waitingCount} waiting{d.isAvailable ? '' : ' · on break'}</option>)}
          </select></Field>
          <Field label="Priority"><select className="field" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}>
            <option value="NORMAL">Normal</option><option value="PRIORITY">Priority (senior citizen, pregnant, disabled)</option><option value="EMERGENCY">Emergency</option>
          </select></Field>
          {form.priority !== 'NORMAL' && <Field label="Reason (recorded in audit log)"><input className="field" required minLength={3} maxLength={120} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></Field>}
          {deptDoctors.length === 0 && <p className="text-sm font-semibold text-status-crimson">No doctor is set up for this department. Ask an admin.</p>}
          <button className="btn-accent" disabled={busy || deptDoctors.length === 0 || form.name.trim().length < 2}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Printer className="h-4 w-4" />}Issue token &amp; slip</button>
        </div>
      </form>

      <div className="flex min-w-0 flex-col gap-5">
        <div className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
          {(snap?.doctors || []).map((d) => (
            <div key={d.id} className="card p-4">
              <div className="flex items-start justify-between gap-2">
                <div><p className="font-bold">{d.name}</p><p className="text-xs text-muted">{d.roomLabel} · {d.department}</p></div>
                <button type="button" onClick={() => (d.isAvailable ? setBreakDoc(d.id) : void run(() => api.setAvailability(true, undefined, d.id), `${d.name} is on duty`))}
                  className={`rounded-full px-3 py-1 text-xs font-bold ${d.isAvailable ? 'bg-status-emerald/15 text-status-emerald' : 'bg-status-amber/25 text-ink'}`} aria-label={`${d.name}: ${d.isAvailable ? 'on duty, tap to mark break' : 'on break, tap to mark on duty'}`}>
                  {d.isAvailable ? 'On duty' : `Break${d.breakReason ? ` · ${d.breakReason}` : ''}`}
                </button>
              </div>
              <p className="mt-3 text-sm">Now: <b>{d.active ? `${d.active.tokenNumber} (${d.active.status === 'CALLED' ? 'called' : 'in consultation'})` : 'free'}</b></p>
              <p className="text-sm">{d.waitingCount} waiting · avg {d.avgMinutes} min</p>
            </div>
          ))}
        </div>

        <div className="card p-4 sm:p-5">
          <h3 className="mb-4 text-lg font-bold">Queue actions</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            {(snap?.doctors || []).map((d) => (
              <section key={`actions-${d.id}`} className="rounded-2xl border border-cream-line p-4">
                <p className="font-bold">{d.name} · {d.roomLabel}</p>
                <p className="text-sm text-muted">{d.active ? `${d.active.tokenNumber} · ${d.active.status === 'CALLED' ? 'called' : 'in consultation'}` : `${d.waitingCount} waiting`}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {!d.active && <button type="button" className="btn-primary min-h-[40px] px-3" disabled={!d.waitingCount || !d.isAvailable} onClick={() => void run(async () => { const r = await api.callNext(d.id); if (r.calledToken) playChime(); }, `Called next for ${d.name}`)}><BellRing className="h-4 w-4" />Call next</button>}
                  {d.active?.status === 'CALLED' && <>
                    <button type="button" className="btn-primary min-h-[40px] px-3" onClick={() => void run(() => api.startConsultation(d.active!.tokenNumber, d.id), `${d.active!.tokenNumber} started`)}><PlayCircle className="h-4 w-4" />Start</button>
                    <button type="button" className="btn-outline min-h-[40px] px-3" onClick={() => void run(() => api.recall(d.active!.tokenNumber, d.id), `${d.active!.tokenNumber} announced again`)}><Volume2 className="h-4 w-4" />Recall</button>
                    <button type="button" className="btn-outline min-h-[40px] px-3" onClick={() => void run(() => api.markNoShow(d.active!.tokenNumber, d.id), `${d.active!.tokenNumber} skipped`)}><UserX className="h-4 w-4" />Skip</button>
                  </>}
                  {d.active?.status === 'IN_CONSULTATION' && <>
                    <button type="button" className="btn-primary min-h-[40px] px-3" onClick={() => { setCompleteToken(d.active); setCallNextAfterComplete(false); }}><CheckCircle2 className="h-4 w-4" />Complete</button>
                    <button type="button" className="btn-outline min-h-[40px] px-3" onClick={() => { setCompleteToken(d.active); setCallNextAfterComplete(true); }}><BellRing className="h-4 w-4" />Complete &amp; call next</button>
                  </>}
                </div>
              </section>
            ))}
          </div>
        </div>

        <div className="card p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <label className="relative min-w-[220px] flex-1"><span className="sr-only">Search</span><Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" /><input className="field pl-11" placeholder="Search token, name or phone" value={q} onChange={(e) => setQ(e.target.value)} /></label>
            <label className="flex min-h-[44px] items-center gap-2 text-sm font-semibold"><input type="checkbox" className="h-5 w-5" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} />Show finished</label>
          </div>
          {rows.length === 0 ? <p className="py-8 text-center text-muted">No tokens to show.</p> : (
            <ul className="divide-y divide-cream-line">
              {rows.map((t) => (
                <li key={t.id} className="grid gap-3 py-3 md:grid-cols-[110px_1fr_auto] md:items-center">
                  <div className="flex items-center gap-3 md:block"><p className="text-2xl font-extrabold">{t.tokenNumber}</p><StatusBadge status={t.status} language="en" pulse={t.status === 'CALLED'} /></div>
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2 font-semibold">{t.patientName}{t.patientAge ? <span className="text-sm font-normal text-muted">{t.patientAge} yrs</span> : null}<PriorityBadge priority={t.priority} reason={t.priorityReason} /></p>
                    <p className="text-sm text-muted">{t.doctorName} · registered {fmtTime(t.registeredAt)}{t.phoneNumber ? ` · ${t.phoneNumber}` : ''} · {waitLabel(t)}</p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {t.status === 'WAITING' && <>
                      <button className="btn-outline min-h-[38px] px-3" onClick={() => { setPrioTok(t); setPrio({ p: t.priority === 'NORMAL' ? 'PRIORITY' : t.priority, reason: t.priorityReason || '' }); }}>Priority</button>
                      <button className="btn-outline min-h-[38px] px-3" onClick={() => setMoveTok(t)}>Move</button>
                      <button className="btn-outline min-h-[38px] px-3" onClick={() => void reissue(t)}>New PIN</button>
                    </>}
                    {t.status === 'SKIPPED' && <button className="btn-accent min-h-[38px] px-3" onClick={() => void run(() => api.requeueToken(t.tokenNumber), `${t.tokenNumber} is back in the queue`)}>Re-queue</button>}
                    {['WAITING', 'CALLED', 'SKIPPED'].includes(t.status) && <button className="btn-outline min-h-[38px] border-status-crimson px-3 text-status-crimson hover:bg-status-crimson hover:text-white" onClick={() => setCancelTok(t)}>Cancel</button>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <Modal open={Boolean(slip)} onClose={() => setSlip(null)} title="Token slip" wide>
        {slip && <>
          <SlipView slip={slip} />
          <div className="mt-6 flex gap-2 print:hidden"><button className="btn-primary flex-1" onClick={() => window.print()}><Printer className="h-4 w-4" />Print slip</button><button className="btn-outline" onClick={() => setSlip(null)}>Done</button></div>
          <p className="mt-3 text-center text-xs text-muted print:hidden">The PIN is shown only now. If it is lost, use “New PIN”.</p>
        </>}
      </Modal>

      <ConfirmDialog open={Boolean(cancelTok)} tone="danger" title={`Cancel ${cancelTok?.tokenNumber}?`} body={`${cancelTok?.patientName} will be removed from the queue.`} confirmLabel="Cancel token" cancelLabel="Keep"
        onConfirm={() => { const t = cancelTok!; setCancelTok(null); void run(() => api.cancelToken(t.tokenNumber, 'Cancelled at reception'), `${t.tokenNumber} cancelled`); }} onCancel={() => setCancelTok(null)} />

      <Modal open={Boolean(moveTok)} onClose={() => setMoveTok(null)} title={`Move ${moveTok?.tokenNumber} to another doctor`}>
        <div className="grid gap-2">
          {(snap?.doctors || []).filter((d) => d.departmentId === moveTok?.departmentId && d.id !== moveTok?.doctorId).map((d) => (
            <button key={d.id} className="btn-outline justify-between" onClick={() => { const t = moveTok!; setMoveTok(null); void run(() => api.transferToken(t.tokenNumber, d.id), `${t.tokenNumber} moved to ${d.name}`); }}>
              <span>{d.name} · {d.roomLabel}</span><span className="text-xs">{d.waitingCount} waiting</span>
            </button>
          ))}
          {(snap?.doctors || []).filter((d) => d.departmentId === moveTok?.departmentId && d.id !== moveTok?.doctorId).length === 0 && <p className="text-muted">No other doctor in this department.</p>}
        </div>
      </Modal>

      <Modal open={Boolean(prioTok)} onClose={() => setPrioTok(null)} title={`Priority for ${prioTok?.tokenNumber}`}>
        <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); const t = prioTok!; setPrioTok(null); void run(() => api.setPriority(t.tokenNumber, prio.p, prio.reason), 'Priority updated'); }}>
          <Field label="Priority"><select className="field" value={prio.p} onChange={(e) => setPrio({ ...prio, p: e.target.value as Priority })}><option value="NORMAL">Normal</option><option value="PRIORITY">Priority</option><option value="EMERGENCY">Emergency</option></select></Field>
          {prio.p !== 'NORMAL' && <Field label="Reason"><input className="field" required minLength={3} maxLength={120} value={prio.reason} onChange={(e) => setPrio({ ...prio, reason: e.target.value })} /></Field>}
          <button className="btn-primary">Save</button>
        </form>
      </Modal>

      <Modal open={Boolean(completeToken)} onClose={() => setCompleteToken(null)} title={`Complete ${completeToken?.tokenNumber || 'visit'}`}>
        <form className="grid gap-3" onSubmit={(e) => {
          e.preventDefault();
          const token = completeToken;
          if (!token) return;
          const note = diagnosisNote.trim();
          setCompleteToken(null); setDiagnosisNote('');
          void run(async () => {
            const r = await api.completeConsultation(token.tokenNumber, callNextAfterComplete, token.doctorId, note);
            if (r.calledToken) playChime();
          }, `${token.tokenNumber} completed`);
        }}>
          <Field label="Diagnosis / visit note" hint="Optional. Saved with the visit; shown to doctor and administrator.">
            <textarea className="field min-h-28 resize-y" maxLength={1000} value={diagnosisNote} onChange={(e) => setDiagnosisNote(e.target.value)} />
          </Field>
          <button className="btn-primary"><CheckCircle2 className="h-4 w-4" />{callNextAfterComplete ? 'Save and call next' : 'Save and complete'}</button>
        </form>
      </Modal>

      <Modal open={Boolean(breakDoc)} onClose={() => setBreakDoc(null)} title="Mark doctor on break">
        <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); const id = breakDoc!; setBreakDoc(null); void run(() => api.setAvailability(false, breakReason, id), 'Marked on break'); }}>
          <Field label="Reason"><select className="field" value={breakReason} onChange={(e) => setBreakReason(e.target.value)}>{['Lunch', 'Emergency call', 'Rounds', 'Short break'].map((r) => <option key={r}>{r}</option>)}</select></Field>
          <button className="btn-primary">Mark on break</button>
        </form>
      </Modal>
    </div>
  );
};
