import { useState } from 'react';
import { ArrowLeft, Loader2, LogIn, ShieldCheck, ShoppingCart, Truck, UserPlus } from 'lucide-react';
import { useStore } from '../lib/store';
import { DEMO_ACCOUNTS, DEMO_PASSWORD } from '../lib/auth';
import { SABAH_LOCATIONS } from '../lib/data';
import type { AppUser } from '../lib/types';

type Mode = 'signin' | 'register';

export default function AuthPage({
  intendedRole, onBack, onDone,
}: {
  intendedRole: AppUser['role'];
  onBack: () => void;
  onDone: (user: AppUser) => void;
}) {
  const store = useStore();
  const [mode, setMode] = useState<Mode>('signin');
  const [role, setRole] = useState<'customer' | 'supplier'>(intendedRole === 'supplier' ? 'supplier' : 'customer');
  const [form, setForm] = useState({ email: '', password: '', businessName: '', phone: '', district: SABAH_LOCATIONS[0] });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const run = async (job: () => Promise<AppUser>) => {
    setBusy(true);
    setError('');
    try {
      onDone(await job());
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'signin') void run(() => store.login(form.email, form.password));
    else void run(() => store.register({ ...form, role }));
  };

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="min-h-screen bg-neutral-50 dark:bg-neutral-950 flex flex-col">
      <div className="max-w-md mx-auto w-full px-4 sm:px-6 py-10 flex-1 flex flex-col justify-center">
        <button onClick={onBack} className="btn-ghost self-start mb-6 !pl-0 text-neutral-500">
          <ArrowLeft size={18} /> Back
        </button>

        <div className="card p-6 sm:p-7 animate-fade-up">
          <h1 className="text-2xl font-extrabold font-display text-neutral-900 dark:text-white">
            {mode === 'signin' ? 'Welcome back' : 'Create your account'}
          </h1>
          <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
            {mode === 'signin' ? 'Sign in to continue to SupplyBah.' : 'Register as a buyer or a supplier in Sabah.'}
          </p>

          <div className="mt-5 grid grid-cols-2 gap-1 p-1 rounded-xl bg-neutral-100 dark:bg-neutral-800">
            {(['signin', 'register'] as const).map((m) => (
              <button
                key={m} type="button" onClick={() => { setMode(m); setError(''); }}
                className={`py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${mode === m ? 'bg-white dark:bg-neutral-900 shadow text-primary-700 dark:text-primary-300' : 'text-neutral-500'}`}
              >
                {m === 'signin' ? 'Sign in' : 'Register'}
              </button>
            ))}
          </div>

          <form onSubmit={submit} className="mt-5 space-y-4">
            {mode === 'register' && (
              <>
                <div className="grid grid-cols-2 gap-3">
                  {([['customer', 'Customer', <ShoppingCart key="c" size={16} />], ['supplier', 'Supplier', <Truck key="s" size={16} />]] as const).map(([r, label, icon]) => (
                    <button
                      key={r} type="button" onClick={() => setRole(r)}
                      className={`flex items-center justify-center gap-2 py-2.5 rounded-xl border-2 text-sm font-semibold cursor-pointer transition ${role === r ? 'border-primary-600 text-primary-700 dark:text-primary-300 bg-primary-50 dark:bg-primary-900/30' : 'border-neutral-200 dark:border-neutral-700 text-neutral-500'}`}
                    >
                      {icon} {label}
                    </button>
                  ))}
                </div>
                <div>
                  <label className="label">Business name</label>
                  <input className="input" required value={form.businessName} onChange={set('businessName')} placeholder="e.g. Kopitiam Sinar Sdn Bhd" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label">Phone</label>
                    <input className="input" value={form.phone} onChange={set('phone')} placeholder="+60 12-345 6789" />
                  </div>
                  <div>
                    <label className="label">District</label>
                    <select className="input" value={form.district} onChange={set('district')}>
                      {SABAH_LOCATIONS.map((d) => <option key={d}>{d}</option>)}
                    </select>
                  </div>
                </div>
              </>
            )}
            <div>
              <label className="label">Email</label>
              <input className="input" type="email" required autoComplete="email" value={form.email} onChange={set('email')} />
            </div>
            <div>
              <label className="label">Password</label>
              <input className="input" type="password" required minLength={6} autoComplete={mode === 'signin' ? 'current-password' : 'new-password'} value={form.password} onChange={set('password')} />
            </div>

            {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20 rounded-lg px-3 py-2">{error}</p>}

            <button className="btn-primary w-full !py-3" disabled={busy}>
              {busy ? <Loader2 size={17} className="animate-spin" /> : mode === 'signin' ? <LogIn size={17} /> : <UserPlus size={17} />}
              {mode === 'signin' ? 'Sign in' : 'Create account'}
            </button>
          </form>
        </div>

        <div className="card p-5 mt-5">
          <p className="flex items-center gap-2 text-sm font-bold text-neutral-900 dark:text-white">
            <ShieldCheck size={16} className="text-primary-600" /> Demo accounts
          </p>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
            One click to explore. Password for all: <code className="font-mono">{DEMO_PASSWORD}</code>
          </p>
          <div className="mt-3 grid gap-2">
            {DEMO_ACCOUNTS.map((a) => (
              <button
                key={a.role} type="button" disabled={busy}
                onClick={() => void run(() => store.demoLogin(a.role))}
                className="flex items-center justify-between rounded-xl border border-neutral-200 dark:border-neutral-700 px-4 py-2.5 text-left hover:border-primary-400 transition cursor-pointer disabled:opacity-60"
              >
                <span>
                  <span className="block text-sm font-semibold text-neutral-900 dark:text-white">{a.label}</span>
                  <span className="block text-xs text-neutral-400">{a.email}</span>
                </span>
                <LogIn size={16} className="text-primary-600" />
              </button>
            ))}
          </div>
          <p className="text-[11px] text-neutral-400 mt-3">
            {store.cloud
              ? 'Connected to the cloud database: data is shared between devices.'
              : 'Local demo mode: data stays in this browser only.'}
          </p>
        </div>
      </div>
    </div>
  );
}
