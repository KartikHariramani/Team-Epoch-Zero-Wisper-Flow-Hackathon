import React, { useEffect, useRef, useState } from 'react';
import { Coffee, Volume2, VolumeX, WifiOff } from 'lucide-react';
import { api } from '../services/api';
import { usePolling } from '../hooks/usePolling';
import { announceCall } from '../services/announce';
import { BoardDoctor } from '../types';

/** Public lobby TV: token numbers only. Open at /#/display on a wall-mounted screen. */
export default function Board() {
  const { data, error } = usePolling(() => api.board(), 3000);
  const [sound, setSound] = useState(false);
  const [now, setNow] = useState(new Date());
  const seen = useRef<Record<string, string> | null>(null);
  const soundRef = useRef(sound); soundRef.current = sound;

  useEffect(() => { const id = window.setInterval(() => setNow(new Date()), 1000); return () => window.clearInterval(id); }, []);
  useEffect(() => { document.title = 'Queue display'; }, []);

  // Keep the screen awake (best effort).
  useEffect(() => {
    let lock: { release: () => Promise<void> } | null = null;
    const get = async () => { try { lock = await (navigator as any).wakeLock?.request('screen'); } catch { /* unsupported */ } };
    void get();
    const vis = () => { if (!document.hidden) void get(); };
    document.addEventListener('visibilitychange', vis);
    return () => { document.removeEventListener('visibilitychange', vis); void lock?.release(); };
  }, []);

  // Announce every new call AND every re-announce (callCount grows). The first load only records state.
  useEffect(() => {
    if (!data) return;
    const next: Record<string, string> = {};
    for (const d of data.doctors) {
      const key = d.nowServing && d.nowStatus === 'CALLED' ? `${d.nowServing}#${d.callCount}` : '';
      next[d.doctorId] = key;
      if (seen.current && key && seen.current[d.doctorId] !== key && soundRef.current) announceCall(d.nowServing!, d.roomLabel, d.callCount);
    }
    seen.current = next;
  }, [data]);

  const stale = error || (data && Date.now() - Date.parse(data.updatedAt) > 20000);
  const docs = data?.doctors || [];

  return (
    <div className="min-h-screen bg-ink p-4 text-cream sm:p-8">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div><h1 className="text-3xl font-bold sm:text-5xl">{data?.hospitalName || 'Outpatient Queue'}</h1><p className="mt-1 text-lg opacity-70">Watch for your token number · अपना टोकन नंबर देखें · तुमचा टोकन नंबर पहा</p></div>
        <div className="flex items-center gap-4">
          <button onClick={() => { setSound((s) => !s); if (!sound) announceCall('A-0', 'sound check'); }} className={`inline-flex min-h-[48px] items-center gap-2 rounded-full border px-5 text-base font-semibold ${sound ? 'border-status-emerald bg-status-emerald/20' : 'border-cream/50 hover:bg-cream/10'}`}>
            {sound ? <Volume2 className="h-5 w-5" /> : <VolumeX className="h-5 w-5" />}{sound ? 'Sound on' : 'Enable sound'}
          </button>
          <time className="text-4xl font-bold tabular-nums sm:text-5xl">{now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</time>
        </div>
      </header>

      {stale && <p role="alert" className="mb-6 flex items-center gap-3 rounded-2xl bg-status-crimson px-5 py-3 text-xl font-semibold"><WifiOff className="h-6 w-6" />Reconnecting… the information below may be out of date.</p>}

      {docs.length === 0 ? <p className="mt-20 text-center text-3xl opacity-70">{data ? 'No doctors are scheduled yet.' : 'Loading…'}</p> : (
        <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">{docs.map((d: BoardDoctor) => <DoctorTile key={d.doctorId} d={d} />)}</div>
      )}
      <p className="mt-8 text-center text-base opacity-60">Times are estimates and may change · Names are never shown on this screen</p>
    </div>
  );
}

function DoctorTile({ d }: { d: BoardDoctor }) {
  const called = d.nowStatus === 'CALLED';
  return (
    <section className={`rounded-[28px] border p-6 ${called ? 'animate-pulse-ring border-status-emerald bg-status-emerald/15' : 'border-cream/20 bg-ink-soft'}`} aria-label={`${d.doctorName}, ${d.roomLabel}`}>
      <div className="flex items-start justify-between gap-3"><div><p className="text-2xl font-bold">{d.roomLabel}</p><p className="text-lg opacity-75">{d.doctorName} · {d.department}</p></div>
        {!d.isAvailable && <span className="inline-flex items-center gap-2 rounded-full bg-status-amber px-4 py-1 text-base font-bold text-ink"><Coffee className="h-5 w-5" />Break</span>}</div>
      <p className="mt-5 text-sm font-semibold uppercase tracking-[0.2em] opacity-70">{called ? 'Please go in' : d.nowServing ? 'In consultation' : 'Now serving'}</p>
      <p className={`text-7xl font-extrabold leading-none tracking-tight sm:text-8xl ${called ? 'text-status-emerald' : ''}`}>{d.nowServing || <span className="opacity-25">– –</span>}</p>
      <div className="mt-5 border-t border-cream/15 pt-4"><p className="text-sm font-semibold uppercase tracking-[0.2em] opacity-70">Next</p>
        <p className="mt-1 text-3xl font-bold">{d.nextUp.length ? d.nextUp.join('   ·   ') : 'No one waiting'}</p>
        <p className="mt-1 text-lg opacity-70">{d.waitingCount} waiting</p></div>
    </section>
  );
}
