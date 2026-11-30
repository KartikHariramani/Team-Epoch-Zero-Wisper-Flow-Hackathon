import React, { Suspense, lazy, useEffect, useState } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import '@fontsource/hanken-grotesk/latin-400.css';
import '@fontsource/hanken-grotesk/latin-600.css';
import '@fontsource/hanken-grotesk/latin-700.css';
import '@fontsource/hanken-grotesk/latin-800.css';
import '@fontsource/noto-sans-devanagari/devanagari-400.css';
import '@fontsource/noto-sans-devanagari/devanagari-600.css';
import '@fontsource/noto-sans-devanagari/devanagari-700.css';
import './index.css';

// Staff and lobby screens are code-split so patients' phones download only what they use.
const StaffApp = lazy(() => import('./staff/StaffApp'));
const Board = lazy(() => import('./display/Board'));

const route = () => (window.location.hash.startsWith('#/staff') ? 'staff' : window.location.hash.startsWith('#/display') ? 'display' : 'patient');

function Root() {
  const [r, setR] = useState(route());
  useEffect(() => { const on = () => setR(route()); window.addEventListener('hashchange', on); return () => window.removeEventListener('hashchange', on); }, []);
  return (
    <Suspense fallback={<p className="p-10 text-center text-muted">Loading…</p>}>
      {r === 'staff' ? <StaffApp /> : r === 'display' ? <Board /> : <App />}
    </Suspense>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(<React.StrictMode><Root /></React.StrictMode>);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => { navigator.serviceWorker.register('/sw.js').catch(() => undefined); });
}
