import React from 'react';
import { Languages, Check } from 'lucide-react';
import { SupportedLanguage } from '../types';

export interface LanguageSelectorProps {
  selectedLanguage: SupportedLanguage;
  onLanguageChange: (language: SupportedLanguage) => void;
  compact?: boolean;
}

interface LanguageOption {
  code: SupportedLanguage;
  nativeLabel: string;
  subLabel: string;
  badge: string;
}

const LANGUAGES: LanguageOption[] = [
  { code: 'hi', nativeLabel: 'हिन्दी', subLabel: 'Hindi', badge: 'HI' },
  { code: 'mr', nativeLabel: 'मराठी', subLabel: 'Marathi', badge: 'MR' },
  { code: 'en', nativeLabel: 'English', subLabel: 'English', badge: 'EN' }
];

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  selectedLanguage,
  onLanguageChange,
  compact = false
}) => {
  if (compact) {
    return (
      <div className="flex items-center gap-1.5 bg-slate-800/90 border border-slate-700 p-1 rounded-xl shadow-sm">
        <Languages className="w-4 h-4 text-sky-400 ml-1.5 shrink-0" />
        <div className="flex gap-1">
          {LANGUAGES.map((lang) => {
            const isSelected = selectedLanguage === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => onLanguageChange(lang.code)}
                aria-pressed={isSelected}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all ${
                  isSelected
                    ? 'bg-sky-600 text-white shadow-md'
                    : 'text-slate-300 hover:text-white hover:bg-slate-700/60'
                }`}
              >
                {lang.nativeLabel}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 bg-slate-800/90 border border-slate-700/80 p-1.5 rounded-2xl shadow-lg">
      <div className="hidden sm:flex items-center gap-1.5 px-2 text-slate-400 text-xs font-semibold uppercase tracking-wider">
        <Languages className="w-4 h-4 text-sky-400" />
        <span>भाषा</span>
      </div>
      <div className="grid grid-cols-3 gap-1 w-full sm:w-auto">
        {LANGUAGES.map((lang) => {
          const isSelected = selectedLanguage === lang.code;
          return (
            <button
              key={lang.code}
              type="button"
              onClick={() => onLanguageChange(lang.code)}
              aria-pressed={isSelected}
              className={`flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl font-bold text-xs sm:text-sm transition-all duration-200 select-none ${
                isSelected
                  ? 'bg-gradient-to-r from-sky-600 to-sky-500 text-white shadow-md shadow-sky-600/30 ring-2 ring-sky-400/50'
                  : 'bg-slate-800/60 text-slate-300 hover:bg-slate-700 hover:text-white border border-slate-700/50'
              }`}
            >
              <span>{lang.nativeLabel}</span>
              <span
                className={`text-[10px] px-1 rounded uppercase font-mono ${
                  isSelected ? 'bg-sky-700/80 text-sky-100' : 'bg-slate-700/60 text-slate-400'
                }`}
              >
                {lang.badge}
              </span>
              {isSelected && <Check className="w-3.5 h-3.5 text-white shrink-0 ml-0.5" />}
            </button>
          );
        })}
      </div>
    </div>
  );
};

export default LanguageSelector;
