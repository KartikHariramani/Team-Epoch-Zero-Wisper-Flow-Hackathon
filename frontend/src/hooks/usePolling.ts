import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * Polls `fn` on an interval. Pauses while the tab is hidden (saves battery/data on patients' phones and
 * server load), refreshes immediately when the tab becomes visible again, and never overlaps requests.
 * `fn` may return null to mean "nothing to fetch".
 */
export function usePolling<T>(fn: () => Promise<T | null>, intervalMs: number, enabled = true, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const fnRef = useRef(fn); fnRef.current = fn;
  const busy = useRef(false);
  const alive = useRef(true);

  const refresh = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const out = await fnRef.current();
      if (!alive.current) return;
      setData(out); setError(null); setLastUpdated(new Date());
    } catch (e) {
      if (alive.current) setError(e as Error);
    } finally {
      busy.current = false;
      if (alive.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    if (!enabled) { setLoading(false); return () => { alive.current = false; }; }
    setLoading(true);
    void refresh();
    const id = window.setInterval(() => { if (!document.hidden) void refresh(); }, intervalMs);
    const onVis = () => { if (!document.hidden) void refresh(); };
    document.addEventListener('visibilitychange', onVis);
    return () => { alive.current = false; window.clearInterval(id); document.removeEventListener('visibilitychange', onVis); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, intervalMs, refresh, ...deps]);

  return { data, error, loading, lastUpdated, refresh };
}
