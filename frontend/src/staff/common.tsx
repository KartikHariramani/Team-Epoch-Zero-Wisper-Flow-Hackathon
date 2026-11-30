import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { Priority, StaffToken } from '../types';

export const fmtTime = (iso?: string) => (iso ? new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—');
export const minutesSince = (iso?: string) => (iso ? Math.max(0, Math.floor((Date.now() - Date.parse(iso)) / 60000)) : 0);

export const PriorityBadge: React.FC<{ priority: Priority; reason?: string }> = ({ priority, reason }) => {
  if (priority === 'NORMAL') return null;
  const emergency = priority === 'EMERGENCY';
  return (
    <span title={reason} className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-bold uppercase tracking-wide ${emergency ? 'bg-status-crimson text-white' : 'bg-status-amber/20 text-ink'}`}>
      {emergency ? 'Emergency' : 'Priority'}
    </span>
  );
};

export const Field: React.FC<{ label: string; hint?: string; children: React.ReactNode; className?: string }> = ({ label, hint, children, className = '' }) => (
  <label className={`block ${className}`}>
    <span className="eyebrow mb-1 block pl-2">{label}</span>
    {children}
    {hint && <span className="mt-1 block pl-2 text-xs text-muted">{hint}</span>}
  </label>
);

export const Modal: React.FC<{ open: boolean; title: string; onClose: () => void; children: React.ReactNode; wide?: boolean }> = ({ open, title, onClose, children, wide }) => {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    ref.current?.querySelector<HTMLElement>('input,select,textarea,button:not([data-close])')?.focus();
    return () => { document.removeEventListener('keydown', onKey); prev?.focus?.(); };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/60 p-3 sm:items-center print:static print:bg-transparent" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div ref={ref} role="dialog" aria-modal="true" aria-label={title} className={`card w-full ${wide ? 'max-w-2xl' : 'max-w-md'} max-h-[92vh] overflow-y-auto p-6 print:max-h-none print:border-0 print:shadow-none`}>
        <div className="mb-4 flex items-start justify-between gap-4 print:hidden">
          <h2 className="text-xl font-bold">{title}</h2>
          <button type="button" data-close onClick={onClose} className="btn-ghost min-h-[40px] px-2" aria-label="Close"><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
};

/** Signs the user out after `minutes` without interaction (shared hospital PCs). */
export function useIdleLogout(minutes: number, onIdle: () => void, active: boolean) {
  const cb = useRef(onIdle); cb.current = onIdle;
  useEffect(() => {
    if (!active) return;
    let timer = window.setTimeout(() => cb.current(), minutes * 60_000);
    const reset = () => { window.clearTimeout(timer); timer = window.setTimeout(() => cb.current(), minutes * 60_000); };
    const evs = ['pointerdown', 'keydown', 'touchstart'];
    evs.forEach((e) => window.addEventListener(e, reset, { passive: true }));
    return () => { window.clearTimeout(timer); evs.forEach((e) => window.removeEventListener(e, reset)); };
  }, [minutes, active]);
}

export const waitLabel = (t: StaffToken) => (t.status === 'WAITING' ? (t.estimatedMinutes <= 0 ? 'Next' : `~${t.estimatedMinutes} min`) : '—');
