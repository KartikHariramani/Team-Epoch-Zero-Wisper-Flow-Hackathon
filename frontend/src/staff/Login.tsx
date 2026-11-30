import React, { useState } from 'react';
import { Loader2, LockKeyhole } from 'lucide-react';
import { api, staffSession } from '../services/api';
import { Staff } from '../types';
import { BrandMark } from '../components/ui';
import { Field } from './common';

export const LoginForm: React.FC<{ hospitalName?: string; onSignedIn: (s: Staff) => void }> = ({ hospitalName, onSignedIn }) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setBusy(true); setError(null);
    try { const r = await api.login(username, password); staffSession.set(r.token); onSignedIn(r.staff); }
    catch (err) { setError(err instanceof Error ? err.message : 'Sign-in failed.'); }
    finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="card mx-auto w-full max-w-md p-8">
      <div className="mb-6 flex items-center gap-3"><span className="rounded-2xl bg-ink p-2 text-cream"><BrandMark /></span><div><h1 className="text-2xl font-bold">Staff sign-in</h1><p className="text-sm text-muted">{hospitalName || 'MediFlow Voice'}</p></div></div>
      <div className="grid gap-4">
        <Field label="Username"><input className="field" value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoCapitalize="none" required autoFocus /></Field>
        <Field label="Password"><input className="field" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required /></Field>
        {error && <p role="alert" className="text-sm font-semibold text-status-crimson">{error}</p>}
        <button className="btn-primary" disabled={busy || !username || !password}>{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <LockKeyhole className="h-4 w-4" />}Sign in</button>
        <a href="#/" className="text-center text-sm font-semibold text-muted underline">Back to patient view</a>
      </div>
    </form>
  );
};

export const ChangePassword: React.FC<{ forced?: boolean; onDone: (s: Staff) => void; onCancel?: () => void }> = ({ forced, onDone, onCancel }) => {
  const [cur, setCur] = useState(''); const [n1, setN1] = useState(''); const [n2, setN2] = useState('');
  const [busy, setBusy] = useState(false); const [error, setError] = useState<string | null>(null);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (n1 !== n2) { setError('The two new passwords do not match.'); return; }
    setBusy(true); setError(null);
    try { const r = await api.changePassword(cur, n1); staffSession.set(r.token); onDone(r.staff); }
    catch (err) { setError(err instanceof Error ? err.message : 'Could not change password.'); }
    finally { setBusy(false); }
  };
  return (
    <form onSubmit={submit} className="card mx-auto w-full max-w-md p-8">
      <h1 className="text-2xl font-bold">{forced ? 'Set a new password' : 'Change password'}</h1>
      {forced && <p className="mt-1 text-sm text-muted">You are using a temporary password. Choose your own to continue.</p>}
      <div className="mt-5 grid gap-4">
        <Field label={forced ? 'Temporary password' : 'Current password'}><input className="field" type="password" value={cur} onChange={(e) => setCur(e.target.value)} autoComplete="current-password" required /></Field>
        <Field label="New password" hint="At least 10 characters, with letters and digits."><input className="field" type="password" value={n1} onChange={(e) => setN1(e.target.value)} autoComplete="new-password" minLength={10} required /></Field>
        <Field label="Repeat new password"><input className="field" type="password" value={n2} onChange={(e) => setN2(e.target.value)} autoComplete="new-password" required /></Field>
        {error && <p role="alert" className="text-sm font-semibold text-status-crimson">{error}</p>}
        <div className="flex gap-2">
          <button className="btn-primary flex-1" disabled={busy}>{busy && <Loader2 className="h-4 w-4 animate-spin" />}Save password</button>
          {!forced && onCancel && <button type="button" className="btn-outline" onClick={onCancel}>Cancel</button>}
        </div>
      </div>
    </form>
  );
};
