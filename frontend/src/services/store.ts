/** localStorage wrapper that never throws (storage can be blocked in private/kiosk modes). */
export const store = {
  get(key: string): string | null { try { return window.localStorage.getItem(key); } catch { return null; } },
  set(key: string, value: string | null) {
    try { value === null ? window.localStorage.removeItem(key) : window.localStorage.setItem(key, value); } catch { /* ignore */ }
  }
};
