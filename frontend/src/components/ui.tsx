import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, ChevronRight, Info, X } from 'lucide-react';
import { SupportedLanguage, TokenStatus } from '../types';
import { t } from '../i18n';

/* ───────────────────────── Toasts ───────────────────────── */

type ToastKind = 'success' | 'error' | 'info';
interface ToastItem { id: number; kind: ToastKind; message: string }
interface ToastApi { push: (kind: ToastKind, message: string) => void }

const ToastContext = createContext<ToastApi>({ push: () => undefined });
export const useToast = () => useContext(ToastContext);

const TOAST_STYLE: Record<ToastKind, { icon: React.ReactNode; ring: string }> = {
  success: { icon: <CheckCircle2 className="h-5 w-5 text-status-emerald" aria-hidden />, ring: 'border-status-emerald/40' },
  error: { icon: <AlertTriangle className="h-5 w-5 text-status-crimson" aria-hidden />, ring: 'border-status-crimson/40' },
  info: { icon: <Info className="h-5 w-5 text-status-sky" aria-hidden />, ring: 'border-status-sky/40' }
};

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id: number) => setItems((cur) => cur.filter((i) => i.id !== id)), []);
  const push = useCallback(
    (kind: ToastKind, message: string) => {
      const id = nextId.current++;
      setItems((cur) => [...cur.slice(-3), { id, kind, message }]);
      window.setTimeout(() => dismiss(id), kind === 'error' ? 7000 : 4500);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ push }}>
      {children}
      {/* aria-live so screen readers announce feedback without stealing focus */}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4"
        role="region"
        aria-live="polite"
        aria-label="Notifications"
      >
        {items.map((i) => (
          <div
            key={i.id}
            role={i.kind === 'error' ? 'alert' : 'status'}
            className={`pointer-events-auto flex w-full max-w-md animate-fade-up items-start gap-3 rounded-2xl border bg-cream-paper px-4 py-3 text-sm font-medium shadow-card ${TOAST_STYLE[i.kind].ring}`}
          >
            <span className="mt-0.5 shrink-0">{TOAST_STYLE[i.kind].icon}</span>
            <span className="flex-1 leading-snug">{i.message}</span>
            <button
              type="button"
              onClick={() => dismiss(i.id)}
              className="-m-1 rounded-full p-2 text-muted hover:bg-ink/5 hover:text-ink"
              aria-label="Dismiss"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

/* ───────────────────────── Confirm dialog ───────────────────────── */

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  cancelLabel: string;
  tone?: 'danger' | 'default';
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({ open, title, body, confirmLabel, cancelLabel, tone = 'default', onConfirm, onCancel }) => {
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onCancel(); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/60 p-4 sm:items-center" onClick={onCancel}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-body"
        className="w-full max-w-md animate-fade-up rounded-[28px] bg-cream-paper p-6 shadow-orb"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="confirm-title" className="text-xl font-bold tracking-tight">{title}</h2>
        <p id="confirm-body" className="mt-2 text-base leading-relaxed text-muted">{body}</p>
        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button ref={cancelRef} type="button" className="btn-outline" onClick={onCancel}>{cancelLabel}</button>
          <button
            type="button"
            className={`btn ${tone === 'danger' ? 'bg-status-crimson text-white hover:bg-status-crimson/90' : 'bg-ink text-cream hover:bg-ink-soft'}`}
            onClick={onConfirm}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

/* ───────────────────────── Status badge ───────────────────────── */

const BADGE_TONE: Record<string, string> = {
  WAITING: 'bg-accent-soft text-[#8a4a0b] border-accent/40',
  CALLED: 'bg-status-emerald/10 text-[#0b7a50] border-status-emerald/40',
  IN_CONSULTATION: 'bg-status-sky/10 text-[#1b6fae] border-status-sky/40',
  COMPLETED: 'bg-ink/5 text-ink/70 border-ink/15',
  CANCELLED: 'bg-ink/5 text-muted border-ink/15',
  SKIPPED: 'bg-status-crimson/10 text-[#a51f2d] border-status-crimson/30',
  NO_ACTIVE_TOKEN: 'bg-ink/5 text-muted border-ink/15'
};

export const StatusBadge: React.FC<{ status: TokenStatus | string; language: SupportedLanguage; pulse?: boolean }> = ({ status, language, pulse }) => {
  const label = (t(language).status as Record<string, string>)[status] || status;
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-bold ${BADGE_TONE[status] || BADGE_TONE.NO_ACTIVE_TOKEN}`}>
      <span className={`h-1.5 w-1.5 rounded-full bg-current ${pulse ? 'animate-pulse' : ''}`} aria-hidden />
      {label}
    </span>
  );
};

/* ───────────────────────── Skeleton & empty ───────────────────────── */

export const Skeleton: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`relative overflow-hidden rounded-xl bg-cream-deep ${className}`} aria-hidden>
    <div className="absolute inset-0 -translate-x-full animate-shimmer bg-gradient-to-r from-transparent via-white/60 to-transparent" />
  </div>
);

export const EmptyState: React.FC<{ icon: React.ReactNode; title: string; body?: string; action?: React.ReactNode }> = ({ icon, title, body, action }) => (
  <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
    <div className="flex h-14 w-14 items-center justify-center rounded-full bg-cream-deep text-ink/70">{icon}</div>
    <h3 className="text-lg font-bold tracking-tight">{title}</h3>
    {body && <p className="max-w-sm text-sm leading-relaxed text-muted">{body}</p>}
    {action}
  </div>
);

/* ───────────────────────── Small brand/graphic pieces ───────────────────────── */

/** The circular dark chevron used by text CTAs in the reference design. */
export const ChevronDot: React.FC<{ className?: string; light?: boolean }> = ({ className = '', light }) => (
  <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full ${light ? 'bg-cream text-ink' : 'bg-ink text-cream'} ${className}`} aria-hidden>
    <ChevronRight className="h-3.5 w-3.5" strokeWidth={3} />
  </span>
);

/** Inline layered-sheets glyph that sits inside the hero headline (see reference frame). */
export const StackIcon: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg viewBox="0 0 64 64" className={className} fill="none" aria-hidden>
    <path d="M32 6 58 20 32 34 6 20 32 6Z" fill="#fff" stroke="#1c1c1e" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M6 28 32 42 58 28" fill="#f58a2e" stroke="#1c1c1e" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M6 28v6l26 14 26-14v-6L32 42 6 28Z" fill="#f58a2e" stroke="#1c1c1e" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M6 40v6l26 14 26-14v-6" fill="#fff" stroke="#1c1c1e" strokeWidth="1.6" strokeLinejoin="round" />
    <path d="M32 14v12M26 20h12" stroke="#1c1c1e" strokeWidth="2.4" strokeLinecap="round" />
  </svg>
);

/** Brand mark: rounded square with a yellow dot, as in the reference logo lockup. */
export const BrandMark: React.FC<{ className?: string }> = ({ className = '' }) => (
  <span className={`inline-flex h-8 w-8 items-center justify-center rounded-[9px] border-2 border-cream ${className}`} aria-hidden>
    <span className="h-2.5 w-2.5 rounded-[3px] bg-lime" />
  </span>
);
