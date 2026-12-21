import 'react-native-url-polyfill/auto';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';

/**
 * Supabase client factory. Returns null until EXPO_PUBLIC_SUPABASE_URL and
 * EXPO_PUBLIC_SUPABASE_ANON_KEY are set in .env (see .env.example).
 * The anon key is public by design; row-level security is the protection.
 * The service-role key must never be placed in the app.
 */
declare const process: { env: Record<string, string | undefined> };

let client: SupabaseClient | null = null;

export function getSupabase(): SupabaseClient | null {
  const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
  const anon = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anon || url.includes('YOUR-PROJECT')) return null;
  if (!client) {
    client = createClient(url, anon, {
      auth: { storage: AsyncStorage, autoRefreshToken: true, persistSession: true, detectSessionInUrl: false },
    });
  }
  return client;
}

export const isServerConfigured = () => getSupabase() !== null;
