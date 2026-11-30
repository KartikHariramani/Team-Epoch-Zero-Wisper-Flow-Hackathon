import React from 'react';
import { Clock, Stethoscope, Users, Ticket, Building2, XCircle } from 'lucide-react';
import { SupportedLanguage, TokenStatus } from '../types';
import { t } from '../i18n';
import { EmptyState, Skeleton, StatusBadge } from './ui';

export interface TokenCardProps {
  tokenNumber: string | null;
  patientsAhead: number;
  estimatedMinutes: number;
  status: TokenStatus | string;
  language: SupportedLanguage;
  doctorName?: string;
  departmentName?: string;
  isLoading?: boolean;
  onCancelToken?: () => void;
}

const Stat: React.FC<{ icon: React.ReactNode; label: string; value: React.ReactNode; unit?: string }> = ({ icon, label, value, unit }) => (
  <div className="rounded-2xl bg-cream p-4">
    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted">{icon}{label}</div>
    <div className="mt-2 flex items-baseline gap-1.5">
      <span className="text-4xl font-extrabold leading-none tracking-tight sm:text-5xl">{value}</span>
      {unit && <span className="text-base font-semibold text-muted">{unit}</span>}
    </div>
  </div>
);

export const TokenCard: React.FC<TokenCardProps> = ({
  tokenNumber, patientsAhead, estimatedMinutes, status, language, doctorName, departmentName, isLoading = false, onCancelToken
}) => {
  const d = t(language);

  if (isLoading) {
    return (
      <section className="card p-6" aria-busy="true">
        <Skeleton className="h-4 w-24" />
        <Skeleton className="mt-4 h-16 w-48" />
        <div className="mt-6 grid grid-cols-2 gap-3"><Skeleton className="h-24" /><Skeleton className="h-24" /></div>
      </section>
    );
  }

  if (!tokenNumber) {
    return (
      <section className="card">
        <EmptyState icon={<Ticket className="h-6 w-6" aria-hidden />} title={d.noTokenTitle} body={d.noTokenBody} />
      </section>
    );
  }

  const isCalled = status === 'CALLED' || status === 'IN_CONSULTATION';
  const finished = status === 'COMPLETED' || status === 'CANCELLED' || status === 'SKIPPED';

  return (
    <section className={`card overflow-hidden ${isCalled ? 'border-status-emerald/50' : ''}`} aria-label={d.yourToken}>
      <div className="flex items-start justify-between gap-4 p-6 pb-4">
        <div>
          <p className="eyebrow">{d.yourToken}</p>
          <p className="mt-1 text-6xl font-extrabold leading-none tracking-tighter sm:text-7xl" aria-label={`${d.yourToken} ${tokenNumber}`}>{tokenNumber}</p>
        </div>
        <StatusBadge status={status} language={language} pulse={isCalled} />
      </div>

      {!finished && (
        <div className="grid grid-cols-2 gap-3 px-6">
          <Stat icon={<Users className="h-4 w-4" aria-hidden />} label={d.patientsAhead} value={isCalled ? 0 : patientsAhead} />
          <Stat icon={<Clock className="h-4 w-4" aria-hidden />} label={d.estimatedWait} value={isCalled ? 0 : estimatedMinutes} unit={d.minutesShort} />
        </div>
      )}
      {!finished && <p className="px-6 pt-3 text-xs leading-relaxed text-muted">{d.estimateNote}</p>}

      <dl className="mt-4 grid gap-px border-t border-cream-line bg-cream-line sm:grid-cols-2">
        <div className="flex items-center gap-3 bg-cream-paper px-6 py-3">
          <Stethoscope className="h-4 w-4 shrink-0 text-muted" aria-hidden />
          <div><dt className="text-xs text-muted">{d.doctor}</dt><dd className="text-sm font-semibold">{doctorName || '—'}</dd></div>
        </div>
        <div className="flex items-center gap-3 bg-cream-paper px-6 py-3">
          <Building2 className="h-4 w-4 shrink-0 text-muted" aria-hidden />
          <div><dt className="text-xs text-muted">{d.department}</dt><dd className="text-sm font-semibold">{departmentName || '—'}</dd></div>
        </div>
      </dl>

      {onCancelToken && !finished && (
        <div className="border-t border-cream-line px-6 py-3">
          <button type="button" onClick={onCancelToken} className="inline-flex min-h-[44px] items-center gap-2 rounded-full px-2 text-sm font-semibold text-status-crimson hover:underline">
            <XCircle className="h-4 w-4" aria-hidden />{d.cancelToken}
          </button>
        </div>
      )}
    </section>
  );
};

export default TokenCard;
