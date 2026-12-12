import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const url = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const key = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

/** True when Supabase env vars are present. Otherwise the app runs in local demo mode. */
export const CLOUD = Boolean(url && key);

export const supabase: SupabaseClient | null = CLOUD ? createClient(url!, key!) : null;
