import React, { useState } from 'react';
import { Eye, EyeOff, KeyRound } from 'lucide-react';
import { SupportedLanguage } from '../types';
import { px } from '../i18nExtra';

/** Shows the patient's secret PIN. Expanded + highlighted right after a token is issued. */
export const PinCard: React.FC<{ pin: string; language: SupportedLanguage; fresh?: boolean }> = ({ pin, language, fresh }) => {
  const x = px(language);
  const [show, setShow] = useState(Boolean(fresh));
  return (
    <div className={`card p-5 ${fresh ? 'border-accent ring-2 ring-accent/40' : ''}`}>
      <div className="flex items-center justify-between gap-3">
        <span className="eyebrow flex items-center gap-2"><KeyRound className="h-4 w-4" aria-hidden />{fresh ? x.pinNew : x.pinTitle}</span>
        <button type="button" onClick={() => setShow((v) => !v)} className="btn-ghost min-h-[40px] px-3" aria-pressed={show}>
          {show ? <EyeOff className="h-4 w-4" aria-hidden /> : <Eye className="h-4 w-4" aria-hidden />}{show ? x.pinHide : x.pinShow}
        </button>
      </div>
      <p className="mt-3 font-mono text-4xl font-extrabold tracking-[0.4em]" aria-label={show ? pin.split('').join(' ') : '••••'}>{show ? pin : '••••'}</p>
      <p className="mt-3 text-sm leading-relaxed text-muted">{x.pinHelp}</p>
    </div>
  );
};
export default PinCard;
