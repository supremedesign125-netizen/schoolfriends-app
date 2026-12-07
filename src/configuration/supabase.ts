import { createClient, SupabaseClient } from '@supabase/supabase-js';

const rawUrl = import.meta.env.VITE_SUPABASE_URL?.trim() ?? '';
const rawAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() ?? '';

function isValidHttpUrl(value: string): boolean {
  if (!value) return false;
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export const isSupabaseConfigured: boolean =
  isValidHttpUrl(rawUrl) && rawAnonKey.length > 0;

export const supabaseConfigStatus = {
  configured: isSupabaseConfigured,
  missingVariables: [
    ...(!isValidHttpUrl(rawUrl) ? ['VITE_SUPABASE_URL'] : []),
    ...(rawAnonKey.length === 0 ? ['VITE_SUPABASE_ANON_KEY'] : []),
  ],
  message: isSupabaseConfigured
    ? 'Client Supabase configuré.'
    : 'Configuration Supabase en attente : définis VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY dans ton environnement pour activer l’authentification et la persistance PostgreSQL.',
};

/**
 * Client Supabase public (clé anon uniquement).
 * Ne jamais exposer de clé service_role côté frontend.
 * Compatible avec une réutilisation future sur React Native / Expo.
 */
export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(rawUrl, rawAnonKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    })
  : null;
