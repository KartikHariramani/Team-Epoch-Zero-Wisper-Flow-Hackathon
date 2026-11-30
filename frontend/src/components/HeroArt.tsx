import React from 'react';

/**
 * Decorative layered-sheets illustration (grey / white / chartreuse / orange), echoing the
 * reference hero. The interactive Voice Orb is passed as children and sits in the "lens" position.
 */
const sheet = (y: number) =>
  `M36 ${y} C110 ${y - 44}, 190 ${y + 26}, 266 ${y - 12} S 430 ${y - 52}, 486 ${y - 8} L 500 ${y + 28} C 430 ${y + 62}, 346 ${y + 22}, 262 ${y + 60} S 86 ${y + 70}, 36 ${y + 32} Z`;

export const HeroArt: React.FC<{ children?: React.ReactNode }> = ({ children }) => (
  <div className="relative mx-auto w-full max-w-[520px] select-none">
    <svg viewBox="0 0 520 420" className="w-full animate-float" role="presentation" aria-hidden focusable="false">
      <defs>
        <linearGradient id="sheetGrey" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#e9e9ea" /><stop offset="1" stopColor="#a9abae" /></linearGradient>
        <linearGradient id="sheetWhite" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffffff" /><stop offset="1" stopColor="#d9d9db" /></linearGradient>
        <linearGradient id="sheetOrange" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#ffb25c" /><stop offset="1" stopColor="#f07a1c" /></linearGradient>
        <linearGradient id="sheetLime" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#f0ec3a" /><stop offset="1" stopColor="#b9b400" /></linearGradient>
        <filter id="soft" x="-10%" y="-10%" width="120%" height="130%"><feDropShadow dx="0" dy="14" stdDeviation="12" floodColor="#1c1c1e" floodOpacity="0.18" /></filter>
      </defs>
      <g filter="url(#soft)" stroke="#1c1c1e" strokeOpacity="0.12" strokeWidth="1.2">
        <path d={sheet(300)} fill="url(#sheetOrange)" />
        <path d={sheet(268)} fill="url(#sheetWhite)" />
        <path d={sheet(236)} fill="url(#sheetLime)" />
        <path d={sheet(204)} fill="url(#sheetWhite)" />
        <path d={sheet(160)} fill="url(#sheetGrey)" />
      </g>
    </svg>
    {/* Lens ring + orb */}
    <div className="absolute left-1/2 top-[34%] flex -translate-x-1/2 -translate-y-1/2 flex-col items-center">
      <div className="rounded-full bg-gradient-to-b from-white to-[#d3d3d6] p-3 shadow-orb ring-1 ring-ink/10">
        <div className="rounded-full bg-gradient-to-b from-[#f9b96b] to-accent p-1.5">{children}</div>
      </div>
    </div>
  </div>
);

export default HeroArt;
