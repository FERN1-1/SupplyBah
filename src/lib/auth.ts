import { CLOUD, supabase } from './supabase';
import { SUPPLIERS } from './data';
import type { AppUser, RegisterInput, Supplier } from './types';

export const DEMO_PASSWORD = 'Demo1234!';

export const DEMO_ACCOUNTS: { role: AppUser['role']; email: string; label: string; name: string }[] = [
  { role: 'customer', email: 'customer@supplybah.demo', label: 'Demo Customer', name: 'Warisan Square Kopitiam' },
  { role: 'supplier', email: 'supplier@supplybah.demo', label: 'Demo Supplier', name: 'KK Fresh Market Sdn Bhd' },
  { role: 'admin', email: 'admin@supplybah.demo', label: 'Demo Admin', name: 'SupplyBah Admin' },
];

const safe = {
  get(k: string) { try { return window.localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { window.localStorage.setItem(k, v); } catch { /* storage unavailable */ } },
  del(k: string) { try { window.localStorage.removeItem(k); } catch { /* storage unavailable */ } },
};

// ───────────────────────── Local demo mode (no Supabase) ─────────────────────────
interface LocalUser extends AppUser { password: string }
const USERS_KEY = 'supplybah_users';
const SESSION_KEY = 'supplybah_session';
const EXTRA_SUPPLIERS_KEY = 'supplybah_extra_suppliers';

const seedLocalUsers = (): LocalUser[] => [
  { id: 'local-customer', email: DEMO_ACCOUNTS[0].email, password: DEMO_PASSWORD, role: 'customer', name: DEMO_ACCOUNTS[0].name, phone: '+60 12-345 6789', address: 'Warisan Square, Jalan Sultan Abdul Aziz, 88000 Kota Kinabalu' },
  { id: 'local-supplier', email: DEMO_ACCOUNTS[1].email, password: DEMO_PASSWORD, role: 'supplier', name: DEMO_ACCOUNTS[1].name, phone: '+60 88 234 567', address: 'Lot 42, Jalan Kolam, 88400 Kota Kinabalu', supplierId: 'sup-1' },
  { id: 'local-admin', email: DEMO_ACCOUNTS[2].email, password: DEMO_PASSWORD, role: 'admin', name: DEMO_ACCOUNTS[2].name, phone: '', address: '' },
];

function localUsers(): LocalUser[] {
  const raw = safe.get(USERS_KEY);
  if (raw) { try { return JSON.parse(raw) as LocalUser[]; } catch { /* fall through */ } }
  const seeded = seedLocalUsers();
  safe.set(USERS_KEY, JSON.stringify(seeded));
  return seeded;
}

/** Re-attach suppliers registered earlier in this browser (local mode only). */
function restoreExtraSuppliers() {
  const raw = safe.get(EXTRA_SUPPLIERS_KEY);
  if (!raw) return;
  try {
    for (const s of JSON.parse(raw) as Supplier[]) if (!SUPPLIERS.some((x) => x.id === s.id)) SUPPLIERS.push(s);
  } catch { /* ignore corrupt data */ }
}
if (!CLOUD) restoreExtraSuppliers();

const strip = (u: LocalUser): AppUser => { const { password, ...rest } = u; void password; return rest; };

// ───────────────────────── Cloud helpers ─────────────────────────
async function loadProfile(userId: string, email: string): Promise<AppUser> {
  // The sign-up trigger creates the profile; retry briefly in case of replication lag.
  for (let i = 0; i < 4; i++) {
    const { data } = await supabase!.from('profiles').select('*').eq('id', userId).maybeSingle();
    if (data) {
      return {
        id: userId, email, role: data.role, name: data.business_name || email,
        phone: data.phone ?? '', address: data.address ?? '', supplierId: data.supplier_id ?? undefined,
      };
    }
    await new Promise((r) => setTimeout(r, 400));
  }
  throw new Error('Your profile could not be loaded. Did you run supabase/schema.sql?');
}

// ───────────────────────── Public API ─────────────────────────
export async function restoreSession(): Promise<AppUser | null> {
  if (CLOUD) {
    const { data } = await supabase!.auth.getSession();
    const u = data.session?.user;
    return u ? loadProfile(u.id, u.email ?? '') : null;
  }
  const id = safe.get(SESSION_KEY);
  const found = localUsers().find((u) => u.id === id);
  return found ? strip(found) : null;
}

export async function signIn(email: string, password: string): Promise<AppUser> {
  const e = email.trim().toLowerCase();
  if (CLOUD) {
    const { data, error } = await supabase!.auth.signInWithPassword({ email: e, password });
    if (error) throw new Error(error.message);
    return loadProfile(data.user.id, e);
  }
  const found = localUsers().find((u) => u.email === e && u.password === password);
  if (!found) throw new Error('Invalid email or password.');
  safe.set(SESSION_KEY, found.id);
  return strip(found);
}

export async function signUp(input: RegisterInput): Promise<AppUser> {
  const email = input.email.trim().toLowerCase();
  if (input.password.length < 6) throw new Error('Password must be at least 6 characters.');
  if (!input.businessName.trim()) throw new Error('Please enter your business name.');
  if (CLOUD) {
    const { data, error } = await supabase!.auth.signUp({
      email, password: input.password,
      options: { data: { role: input.role, business_name: input.businessName.trim(), phone: input.phone.trim(), district: input.district } },
    });
    if (error) throw new Error(error.message);
    if (!data.session || !data.user) {
      throw new Error('Account created, but email confirmation is ON in Supabase. Turn it off (Authentication → Providers → Email) or confirm via email, then sign in.');
    }
    return loadProfile(data.user.id, email);
  }
  const users = localUsers();
  if (users.some((u) => u.email === email)) throw new Error('An account with this email already exists.');
  const id = `local-${Math.random().toString(36).slice(2, 10)}`;
  const user: LocalUser = { id, email, password: input.password, role: input.role, name: input.businessName.trim(), phone: input.phone.trim(), address: '' };
  if (input.role === 'supplier') {
    const supplier: Supplier = {
      id: `sup-${id.slice(-6)}`, name: user.name, logo: user.name.replace(/[^A-Za-z]/g, '').slice(0, 3).toUpperCase() || 'SUP',
      rating: 4.5, reviews: 0, location: input.district, deliveryTime: '3-6 hrs', products: 0, verified: false, categories: [],
      description: `New SupplyBah supplier in ${input.district}.`, joined: new Date().toLocaleString('en', { month: 'short', year: 'numeric' }), minOrder: 0,
    };
    SUPPLIERS.push(supplier);
    const extra = (() => { try { return JSON.parse(safe.get(EXTRA_SUPPLIERS_KEY) ?? '[]') as Supplier[]; } catch { return []; } })();
    safe.set(EXTRA_SUPPLIERS_KEY, JSON.stringify([...extra, supplier]));
    user.supplierId = supplier.id;
  }
  safe.set(USERS_KEY, JSON.stringify([...users, user]));
  safe.set(SESSION_KEY, id);
  return strip(user);
}

/** One-click demo login. In cloud mode the account is created on first use. */
export async function demoLogin(role: AppUser['role']): Promise<AppUser> {
  const acct = DEMO_ACCOUNTS.find((a) => a.role === role)!;
  try {
    const u = await signIn(acct.email, DEMO_PASSWORD);
    if (u.role !== role) throw new Error(`Demo ${role} account exists but its role is "${u.role}". See docs/SETUP.md (promote admin).`);
    return u;
  } catch (err) {
    if (!CLOUD || !/invalid login/i.test((err as Error).message)) throw err;
    if (role === 'admin') {
      await signUp({ email: acct.email, password: DEMO_PASSWORD, role: 'customer', businessName: acct.name, phone: '', district: 'Kota Kinabalu' });
      await signOut();
      throw new Error('Demo admin account created. Promote it once in the SQL Editor (see docs/SETUP.md, step 5), then click again.');
    }
    return signUp({ email: acct.email, password: DEMO_PASSWORD, role, businessName: acct.name, phone: '+60 12-345 6789', district: 'Kota Kinabalu' });
  }
}

export async function signOut(): Promise<void> {
  if (CLOUD) await supabase!.auth.signOut();
  else safe.del(SESSION_KEY);
}
