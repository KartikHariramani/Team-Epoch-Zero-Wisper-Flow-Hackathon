import React, { useEffect, useState } from 'react';
import { BellRing, CheckCircle2, Coffee, Loader2, PlayCircle, UserX, Volume2 } from 'lucide-react';
import { api } from '../services/api';
import { playChime } from '../services/chime';
import { Snapshot, StaffToken } from '../types';
import { StatusBadge, useToast } from '../components/ui';
import { Field, Modal, PriorityBadge, fmtTime, minutesSince } from './common';

export const DoctorCabin: React.FC<{ snap: Snapshot | null; doctorId: string | null; refresh: () => Promise<void> }> = ({ snap, doctorId, refresh }) => {
  const toast = useToast();
  const [busy, setBusy] = useState<string | null>(null);
  const [breakOpen, setBreakOpen] = useState(false);
  const [breakReason, setBreakReason] = useState('Lunch');
  const [completeOpen, setCompleteOpen] = useState(false);
  const [diagnosisNote, setDiagnosisNote] = useState('');
  const [callNextAfterComplete, setCallNextAfterComplete] = useState(false);
  const [, tick] = useState(0);
  useEffect(() => { const id = window.setInterval(() => tick((n) => n + 1), 15000); return () => window.clearInterval(id); }, []);

  const doc = snap?.doctors.find((d) => d.id === doctorId) || null;
  const mine = (snap?.tokens || []).filter((t) => t.doctorId === doctorId);
  const waiting = mine.filter((t) => t.status === 'WAITING').sort((a, b) => a.position - b.position);
  const skipped = mine.filter((t) => t.status === 'SKIPPED');
  const completed = mine.filter((t) => t.status === 'COMPLETED').sort((a, b) => Date.parse(b.completedAt || '') - Date.parse(a.completedAt || ''));
  const done = completed.length;
  const active: StaffToken | null = doc?.active || null;

  const act = async (key: string, fn: () => Promise<unknown>, ok?: string) => {
    setBusy(key);
    try { await fn(); if (ok) toast.push('success', ok); } catch (e) { toast.push('error', e instanceof Error ? e.message : 'Action failed.'); }
    await refresh(); setBusy(null);
  };

  if (!snap) return <p className="py-10 text-center text-muted">Loading…</p>;
  if (!doc) return <p role="alert" className="card p-6 font-semibold">This account is not linked to a doctor profile. Ask an administrator.</p>;

  const Btn: React.FC<{ id: string; onClick: () => void; className?: string; icon: React.ReactNode; children: React.ReactNode; disabled?: boolean }> = ({ id, onClick, className = 'btn-primary', icon, children, disabled }) => (
    <button className={`${className} min-h-[56px] px-6 text-base`} onClick={onClick} disabled={Boolean(busy) || disabled}>{busy === id ? <Loader2 className="h-5 w-5 animate-spin" /> : icon}{children}</button>
  );

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_360px]">
      <div className="flex flex-col gap-5">
        <div className="card flex flex-wrap items-center justify-between gap-4 p-5">
          <div><h2 className="text-xl font-bold">{doc.name}</h2><p className="text-sm text-muted">{doc.roomLabel} · {doc.department} · avg {doc.avgMinutes} min · {done} seen today</p></div>
          <button className={doc.isAvailable ? 'btn-outline' : 'btn-accent'} onClick={() => (doc.isAvailable ? setBreakOpen(true) : void act('duty', () => api.setAvailability(true), 'You are on duty'))}>
            <Coffee className="h-4 w-4" />{doc.isAvailable ? 'Go on break' : `On break${doc.breakReason ? ` (${doc.breakReason})` : ''} — resume`}
          </button>
        </div>

        <div className={`card p-6 sm:p-8 ${active?.status === 'CALLED' ? 'ring-2 ring-status-emerald/60' : ''}`} aria-live="polite">
          {!active ? (
            <div className="text-center">
              <p className="eyebrow">No patient in the room</p>
              <p className="mt-2 text-lg text-muted">{waiting.length ? `${waiting.length} waiting. Next: ${waiting[0].tokenNumber}` : 'The queue is empty.'}</p>
              <div className="mt-6"><Btn id="next" icon={<BellRing className="h-5 w-5" />} disabled={!waiting.length || !doc.isAvailable} onClick={() => void act('next', async () => { const r = await api.callNext(); if (r.calledToken) playChime(); }, undefined)}>Call next patient</Btn></div>
              {!doc.isAvailable && <p className="mt-3 text-sm font-semibold text-status-amber">You are on break — resume to call patients.</p>}
            </div>
          ) : (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-3"><StatusBadge status={active.status} language="en" pulse={active.status === 'CALLED'} /><PriorityBadge priority={active.priority} reason={active.priorityReason} /></div>
              <p className="mt-3 text-7xl font-extrabold leading-none tracking-tight">{active.tokenNumber}</p>
              <p className="mt-3 text-2xl font-bold">{active.patientName}{active.patientAge ? <span className="ml-2 text-base font-normal text-muted">{active.patientAge} yrs</span> : null}</p>
              <p className="mt-1 text-sm text-muted">
                {active.status === 'CALLED' ? `Called ${minutesSince(active.calledAt)} min ago · announced ${active.callCount}×` : `In consultation for ${minutesSince(active.startedAt)} min`}
                {active.priorityReason ? ` · ${active.priorityReason}` : ''}
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                {active.status === 'CALLED' ? <>
                  <Btn id="start" icon={<PlayCircle className="h-5 w-5" />} onClick={() => void act('start', () => api.startConsultation(active.tokenNumber))}>Start consultation</Btn>
                  <Btn id="recall" className="btn-outline" icon={<Volume2 className="h-5 w-5" />} onClick={() => void act('recall', () => api.recall(active.tokenNumber), 'Announced again')}>Announce again</Btn>
                  <Btn id="noshow" className="btn-outline" icon={<UserX className="h-5 w-5" />} onClick={() => void act('noshow', () => api.markNoShow(active.tokenNumber), `${active.tokenNumber} marked no-show`)}>Skip / not present</Btn>
                </> : <>
                  <Btn id="complete-next" icon={<CheckCircle2 className="h-5 w-5" />} onClick={() => { setCallNextAfterComplete(true); setCompleteOpen(true); }}>Complete &amp; call next</Btn>
                  <Btn id="complete" className="btn-outline" icon={<CheckCircle2 className="h-5 w-5" />} onClick={() => { setCallNextAfterComplete(false); setCompleteOpen(true); }}>Complete only</Btn>
                </>}
              </div>
            </div>
          )}
        </div>

        {skipped.length > 0 && (
          <div className="card p-5"><h3 className="eyebrow mb-3">No-shows (patient may return)</h3>
            <ul className="divide-y divide-cream-line">{skipped.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-3 py-2"><span><b>{t.tokenNumber}</b> {t.patientName}</span><button className="btn-outline min-h-[38px] px-3" onClick={() => void act(`rq${t.id}`, () => api.requeueToken(t.tokenNumber), `${t.tokenNumber} back in queue`)}>Re-queue</button></li>
            ))}</ul>
          </div>
        )}
        {completed.length > 0 && (
          <div className="card p-5">
            <h3 className="eyebrow mb-3">Recent completed visits</h3>
            <ul className="divide-y divide-cream-line">
              {completed.slice(0, 8).map((t) => (
                <li key={t.id} className="py-3">
                  <p className="flex items-center justify-between gap-3"><b>{t.tokenNumber} · {t.patientName}</b><span className="text-xs text-muted">{t.completedAt ? fmtTime(t.completedAt) : ''}</span></p>
                  <p className="mt-1 whitespace-pre-wrap text-sm text-muted">{t.diagnosisNote || 'No diagnosis or visit note recorded.'}</p>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <aside className="card h-fit p-5">
        <h3 className="mb-3 flex items-center justify-between text-lg font-bold">Waiting <span className="rounded-full bg-ink px-3 py-0.5 text-sm text-cream">{waiting.length}</span></h3>
        {waiting.length === 0 ? <p className="py-6 text-center text-muted">Nobody waiting.</p> : (
          <ol className="divide-y divide-cream-line">{waiting.map((t, i) => (
            <li key={t.id} className="flex items-center justify-between gap-3 py-3">
              <div className="min-w-0"><p className="flex items-center gap-2 font-bold">{i + 1}. {t.tokenNumber}<PriorityBadge priority={t.priority} reason={t.priorityReason} /></p><p className="truncate text-sm text-muted">{t.patientName}{t.patientAge ? `, ${t.patientAge}` : ''}</p></div>
              <div className="text-right text-xs text-muted"><p>since {fmtTime(t.registeredAt)}</p><p>{t.estimatedMinutes <= 0 ? 'next' : `~${t.estimatedMinutes} min`}</p></div>
            </li>))}
          </ol>
        )}
      </aside>

      <Modal open={breakOpen} onClose={() => setBreakOpen(false)} title="Go on break">
        <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); setBreakOpen(false); void act('duty', () => api.setAvailability(false, breakReason), 'Marked on break'); }}>
          <p className="text-sm text-muted">Patients and the lobby screen will see that you are on a short break.</p>
          <Field label="Reason"><select className="field" value={breakReason} onChange={(e) => setBreakReason(e.target.value)}>{['Lunch', 'Emergency call', 'Rounds', 'Short break'].map((r) => <option key={r}>{r}</option>)}</select></Field>
          <button className="btn-primary">Go on break</button>
        </form>
      </Modal>
      <Modal open={completeOpen} onClose={() => setCompleteOpen(false)} title={`Complete ${active?.tokenNumber || 'consultation'}`}>
        <form className="grid gap-3" onSubmit={(e) => {
          e.preventDefault();
          if (!active) return;
          const tokenNumber = active.tokenNumber;
          setCompleteOpen(false);
          const note = diagnosisNote.trim();
          setDiagnosisNote('');
          void act('complete', async () => {
            const r = await api.completeConsultation(tokenNumber, callNextAfterComplete, undefined, note);
            if (r.calledToken) playChime();
          }, `${tokenNumber} completed`);
        }}>
          <Field label="Diagnosis / visit note" hint="Optional. Visible to the doctor and administrator, not reception or the public board.">
            <textarea className="field min-h-28 resize-y" maxLength={1000} value={diagnosisNote} onChange={(e) => setDiagnosisNote(e.target.value)} />
          </Field>
          <button className="btn-primary"><CheckCircle2 className="h-4 w-4" />{callNextAfterComplete ? 'Save and call next' : 'Save and complete'}</button>
        </form>
      </Modal>
    </div>
  );
};
