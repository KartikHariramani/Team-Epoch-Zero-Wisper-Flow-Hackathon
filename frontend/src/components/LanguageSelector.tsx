import React from 'react';
import { SupportedLanguage } from '../types';
import { LANGUAGE_LABELS, t } from '../i18n';

export interface LanguageSelectorProps {
  selectedLanguage: SupportedLanguage;
  onLanguageChange: (language: SupportedLanguage) => void;
  /** Smaller pill used in the header. */
  compact?: boolean;
  /** 'dark' sits on the near-black frame; 'light' on cream surfaces. */
  tone?: 'dark' | 'light';
}

const ORDER: SupportedLanguage[] = ['hi', 'mr', 'en'];

/** Visible three-way language switch (all options shown at once — no hidden dropdown for low-literacy users). */
export const LanguageSelector: React.FC<LanguageSelectorProps> = ({ selectedLanguage, onLanguageChange, compact = false, tone = 'dark' }) => {
  const dark = tone === 'dark';
  const onKey = (e: React.KeyboardEvent) => {
    const i = ORDER.indexOf(selectedLanguage);
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); onLanguageChange(ORDER[(i + 1) % ORDER.length]); }
    if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); onLanguageChange(ORDER[(i + ORDER.length - 1) % ORDER.length]); }
  };

  return (
    <div
      role="radiogroup"
      aria-label={t(selectedLanguage).language}
      onKeyDown={onKey}
      className={`inline-flex items-center rounded-full border p-1 ${dark ? 'border-cream/40' : 'border-ink/30'}`}
    >
      {ORDER.map((code) => {
        const active = code === selectedLanguage;
        return (
          <button
            key={code}
            type="button"
            role="radio"
            aria-checked={active}
            tabIndex={active ? 0 : -1}
            onClick={() => onLanguageChange(code)}
            className={`min-h-[36px] rounded-full px-3 font-semibold transition-colors duration-200 ${compact ? 'text-xs sm:text-sm' : 'text-sm'} ${
              active
                ? dark ? 'bg-cream text-ink' : 'bg-ink text-cream'
                : dark ? 'text-cream/85 hover:bg-cream/10' : 'text-ink/80 hover:bg-ink/5'
            }`}
          >
            {LANGUAGE_LABELS[code].native}
          </button>
        );
      })}
    </div>
  );
};

export default LanguageSelector;
