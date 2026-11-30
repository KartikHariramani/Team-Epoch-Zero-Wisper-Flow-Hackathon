import React, { useCallback, useEffect, useState } from 'react';
import { KeyRound, LogOut, MonitorPlay, ShieldCheck, Stethoscope, UserRound, WifiOff } from 'lucide-react';
import { ApiError, api, staffSession } from '../services/api';
import { usePolling } from '../hooks/usePolling';
import { Staff } from '../types';
import { BrandMark, ToastProvider, useToast } from '../components/ui';
import { ChangePassword, LoginForm } from './Login';
import { Reception } from './Reception';
import { DoctorCabin } from './Doctor';
import { AdminPanel } from './Admin';
import { useIdleLogout } from './common';

type View = 'reception' | 'doctor' | 'admin';

function Inner() {
  const toast = useToast();
  const [staff, setStaff] = useState<Staff | null>(null);
  const [checking, setChecking] = useState(Boolean(staffSession.get()));
  const [view, setView] = useState<View | null>(null);
  const [changing, setChanging] = useState(false);

  const signOut = useCallback((msg?: string) => {
    if (staffSession.get()) void api.logout().catch(() => undefined);
    staffSession.set(null); setStaff(null); setView(null); if (msg) toast.push('info', msg);
  }, [toast]);

  useEffect(() => { staffSession.onUnauthorized(() => { staffSession.set(null); setStaff(null); toast.push('info', 'Please sign in again.'); }); return () => staffSession.onUnauthorized(null); }, [toast]);
  useEffect(() => {
    if (!staffSession.get()) return;
    api.me().then((r) => setStaff(r.staff)).catch(() => staffSession.set(null)).finally(() => setChecking(false));
  }, []);
  useIdleLogout(15, () => signOut('Signed out after 15 minutes of inactivity.'), Boolean(staff));

  const ready = Boolean(staff && !staff.mustChangePassword);
  const { data: snap, error, refresh } = usePolling(() => api.snapshot(), 3000, ready);
  const refreshVoid = useCallback(async () => { await refresh(); }, [refresh]);
  const offline = error instanceof ApiError && error.code === 'NETWORK';

  const role = staff?.role;
  const views: { id: View; label: string; icon: React.ReactNode }[] = [];
  if (role === 'RECEPTION' || role === 'ADMIN') views.push({ id: 'reception', label: 'Reception desk', icon: <UserRound className="h-4 w-4" /> });
  if (role === 'DOCTOR') views.push({ id: 'doctor', label: 'Doctor cabin', icon: <Stethoscope className="h-4 w-4" /> });
  if (role === 'ADMIN') views.push({ id: 'admin', label: 'Admin', icon: <ShieldCheck className="h-4 w-4" /> });
  const current: View | null = view && views.some((v) => v.id === view) ? view : views[0]?.id ?? null;

  return (
    <div className="min-h-screen p-2 sm:p-4">
      <div className="mx-auto max-w-[1400px] rounded-[28px] bg-ink p-2 sm:p-4">
        <header className="flex flex-wrap items-center justify-between gap-3 px-3 py-2 text-cream print:hidden">
          <div className="flex items-center gap-3"><BrandMark /><span className="text-lg font-semibold">MediFlow · Staff</span>{snap?.hospitalName && <span className="hidden text-sm opacity-70 sm:inline">{snap.hospitalName}</span>}</div>
          {staff && !checking && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <a href="#/display" target="_blank" rel="noreferrer" className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-cream/40 px-3 hover:bg-cream/10"><MonitorPlay className="h-4 w-4" />Lobby screen</a>
              <button onClick={() => setChanging(true)} className="inline-flex min-h-[40px] items-center gap-2 rounded-full border border-cream/40 px-3 hover:bg-cream/10"><KeyRound className="h-4 w-4" />Password</button>
              <button onClick={() => signOut()} className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-cream px-3 font-semibold text-ink"><LogOut className="h-4 w-4" />Sign out · {staff.displayName}</button>
            </div>
          )}
        </header>

        <main className="rounded-panel bg-cream p-4 sm:p-8">
          {offline && <p role="alert" className="mb-4 flex items-center gap-2 rounded-2xl bg-status-crimson px-4 py-3 text-sm font-semibold text-white"><WifiOff className="h-4 w-4" />Connection lost — retrying. Do not rely on this screen until it reconnects.</p>}
          {staff?.role === 'RECEPTION' && <p className="mb-4 rounded-2xl border border-ink/10 bg-white px-4 py-3 text-sm"><b>To call a patient:</b> sign in here with the Doctor staff account linked to their doctor profile. An administrator can create that account under Admin → Staff accounts.</p>}
          {checking ? <p className="py-10 text-center text-muted">Checking session…</p>
            : !staff ? <LoginForm hospitalName={snap?.hospitalName} onSignedIn={setStaff} />
            : staff.mustChangePassword ? <ChangePassword forced onDone={setStaff} />
            : (
              <>
                {views.length > 1 && <nav className="mb-6 flex flex-wrap gap-2 print:hidden" aria-label="Staff views">{views.map((v) => (
                  <button key={v.id} onClick={() => setView(v.id)} aria-current={current === v.id ? 'page' : undefined} className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border border-ink/30 px-4 text-sm font-semibold ${current === v.id ? 'bg-ink text-cream' : 'hover:bg-ink/5'}`}>{v.icon}{v.label}</button>))}</nav>}
                {current === 'reception' && <Reception snap={snap} refresh={refreshVoid} />}
                {current === 'doctor' && <DoctorCabin snap={snap} doctorId={staff.doctorId} refresh={refreshVoid} />}
                {current === 'admin' && <AdminPanel snap={snap} refresh={refreshVoid} selfId={staff.id} />}
              </>
            )}
        </main>
      </div>
      {changing && staff && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/60 p-3"><ChangePassword onDone={(s) => { setStaff(s); setChanging(false); toast.push('success', 'Password changed'); }} onCancel={() => setChanging(false)} /></div>
      )}
    </div>
  );
}

export default function StaffApp() { return (<ToastProvider><Inner /></ToastProvider>); }
