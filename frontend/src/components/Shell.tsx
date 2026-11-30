import React from 'react';
import { ChevronRight, Stethoscope, UserRound } from 'lucide-react';
import { SupportedLanguage } from '../types';
import { t } from '../i18n';
import { px } from '../i18nExtra';
import LanguageSelector from './LanguageSelector';
import { BrandMark } from './ui';

export interface ShellProps {
  language: SupportedLanguage;
  onLanguageChange: (l: SupportedLanguage) => void;
  soundEnabled: boolean;
  onSoundChange: (on: boolean) => void;
  onHelp: () => void;
  children: React.ReactNode;
}

const NavPill: React.FC<{ language: SupportedLanguage; className?: string }> = ({ language, className = '' }) => {
  const d = t(language);
  const x = px(language);
  const base = 'inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-full px-4 text-sm font-semibold transition-colors duration-200';
  return (
    <nav aria-label="Main" className={`inline-flex rounded-full border border-ink/80 p-1 ${className}`}>
      <span aria-current="page" className={`${base} bg-ink text-cream`}><UserRound className="h-4 w-4" aria-hidden />{d.navPatient}</span>
      <a href="#/staff" className={`${base} text-ink hover:bg-ink/5`}><Stethoscope className="h-4 w-4" aria-hidden />{x.staffLink}</a>
    </nav>
  );
};

const SoundToggle: React.FC<{ language: SupportedLanguage; on: boolean; onChange: (v: boolean) => void; dark?: boolean }> = ({ language, on, onChange, dark }) => {
  const d = t(language);
  const base = 'min-h-[36px] rounded-full px-4 text-sm font-semibold transition-colors';
  const sel = dark ? 'bg-cream text-ink' : 'bg-ink text-cream';
  const unsel = dark ? 'text-cream hover:bg-cream/10' : 'text-ink hover:bg-ink/5';
  return (
    <div className={`flex items-center gap-3 text-sm ${dark ? 'text-cream' : 'text-ink'}`} role="group" aria-label={d.voiceAnnouncements}>
      <span className="font-medium">{d.voiceAnnouncements}:</span>
      <span className={`inline-flex rounded-full border p-0.5 ${dark ? 'border-cream/40' : 'border-ink/30'}`}>
        <button type="button" aria-pressed={on} onClick={() => onChange(true)} className={`${base} ${on ? sel : unsel}`}>{d.on}</button>
        <button type="button" aria-pressed={!on} onClick={() => onChange(false)} className={`${base} ${!on ? sel : unsel}`}>{d.off}</button>
      </span>
    </div>
  );
};

/**
 * Notched frame layout from the reference design: near-black outer frame, cream content panel,
 * a cream "tab" holding the nav that merges into the panel via inverse-corner fillets, and a
 * notch at the bottom-right holding the audio switch. Below `md` it collapses to a simple
 * header + panel (fillets are decorative only).
 */
export const Shell: React.FC<ShellProps> = ({ language, onLanguageChange, soundEnabled, onSoundChange, onHelp, children }) => {
  const d = t(language);
  return (
    <div className="min-h-screen p-2 sm:p-4 lg:p-8" lang={language}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-ink focus:px-4 focus:py-2 focus:text-cream">Skip to content</a>
      <div className="relative mx-auto max-w-[1440px] rounded-[28px] bg-ink p-2 md:rounded-frame md:p-[30px]">
        <header className="flex flex-wrap items-center justify-between gap-3 px-3 py-3 md:h-[86px] md:flex-nowrap md:items-stretch md:justify-start md:p-0">
          <div className="flex items-center gap-3 text-cream md:w-[150px] md:shrink-0 lg:w-[190px]">
            <BrandMark />
            <span className="text-xl font-semibold tracking-tight">MediFlow</span>
          </div>

          {/* Cream tab with inverse-corner fillets (md+) */}
          <div className="relative mx-9 hidden flex-1 items-center rounded-t-panel bg-cream px-6 md:flex">
            <span className="fillet fillet-cream-l -left-9 bottom-0" aria-hidden />
            <span className="fillet fillet-cream-r -right-9 bottom-0" aria-hidden />
            <NavPill language={language} />
          </div>

          <div className="flex items-center gap-2 md:shrink-0">
            <LanguageSelector selectedLanguage={language} onLanguageChange={onLanguageChange} compact />
            <button type="button" onClick={onHelp} className="hidden min-h-[44px] items-center gap-3 rounded-full border border-cream/40 py-1 pl-4 pr-1.5 text-sm font-semibold text-cream transition-colors hover:bg-cream/10 lg:inline-flex">
              {d.needHelp}
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-cream text-ink"><ChevronRight className="h-4 w-4" strokeWidth={3} aria-hidden /></span>
            </button>
          </div>
        </header>

        <div className="relative rounded-panel bg-cream">
          {/* Nav for small screens lives inside the panel */}
          <div className="flex justify-center px-4 pt-4 md:hidden">
            <NavPill language={language} />
          </div>

          <main id="main" className="px-4 py-8 sm:px-8 md:px-10 md:py-10 md:pb-28">{children}</main>

          <footer className="flex flex-col items-center justify-between gap-3 border-t border-cream-line px-4 py-4 text-xs text-muted sm:px-8 md:hidden">
            <SoundToggle language={language} on={soundEnabled} onChange={onSoundChange} />
            <p>{px(language).privacyNote}</p>
          </footer>

          <p className="absolute bottom-5 left-10 hidden max-w-[40%] text-xs text-muted md:block">{d.footerCopy} · {px(language).privacyNote}</p>

          {/* Bottom-right notch (md+) */}
          <div className="absolute bottom-0 right-0 hidden rounded-tl-panel bg-ink px-7 py-5 md:block">
            <span className="fillet fillet-ink-l bottom-0 -left-9" aria-hidden />
            <span className="fillet fillet-ink-l right-0 -top-9" aria-hidden />
            <SoundToggle language={language} on={soundEnabled} onChange={onSoundChange} dark />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Shell;
