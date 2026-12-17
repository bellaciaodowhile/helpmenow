import { createClient, type SupabaseClient } from '@supabase/supabase-js';

let cachedSupabase: SupabaseClient | null = null;
let cachedConfigKey = '';

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.SUPABASE_URL?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim()
  );
}

export function getSupabaseAdmin(): SupabaseClient {
  const url = process.env.SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !serviceKey) {
    throw new Error('Las credenciales de Supabase no están configuradas en el servidor.');
  }

  const configKey = `${url}|${serviceKey.slice(0, 12)}`;
  if (!cachedSupabase || cachedConfigKey !== configKey) {
    cachedSupabase = createClient(url, serviceKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });
    cachedConfigKey = configKey;
  }

  return cachedSupabase;
}

/**
 * Ephemeral per-request client for supabase.auth.signInWithPassword and
 * supabase.auth.getUser(jwt) so the singleton service-role admin client
 * never gets overwritten with a user's session header.
 */
export function createSupabaseAuthClient(): SupabaseClient {
  const url = process.env.SUPABASE_URL?.trim();
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!url || !serviceKey) {
    throw new Error('Las credenciales de Supabase no están configuradas en el servidor.');
  }

  return createClient(url, serviceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
