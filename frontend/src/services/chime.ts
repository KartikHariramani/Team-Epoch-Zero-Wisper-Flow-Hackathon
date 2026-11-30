/** One shared AudioContext (creating one per chime leaks contexts). Autoplay policies may block until a user gesture. */
let ctx: AudioContext | null = null;
export function playChime(): void {
  try {
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    if (!Ctx) return;
    ctx = ctx || new Ctx();
    if (ctx.state === 'suspended') void ctx.resume();
    const osc = ctx.createOscillator(); const gain = ctx.createGain(); const now = ctx.currentTime;
    osc.type = 'sine';
    osc.frequency.setValueAtTime(587.33, now); osc.frequency.exponentialRampToValueAtTime(880, now + 0.2);
    gain.gain.setValueAtTime(0.25, now); gain.gain.exponentialRampToValueAtTime(0.01, now + 0.45);
    osc.connect(gain); gain.connect(ctx.destination); osc.start(now); osc.stop(now + 0.45);
  } catch { /* ignore */ }
}
