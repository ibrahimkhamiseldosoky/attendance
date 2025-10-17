/**
 * Supabase client config.
 * IMPORTANT: Fill in your Supabase Project URL and Public Anon Key.
 * Get them from: Project Settings → API.
 *
 * Security:
 * - These are public client keys and can be embedded in the frontend.
 * - Ensure your Supabase tables use Row Level Security (RLS) with safe policies.
 */

export const SUPABASE_URL = '' // e.g., 'https://your-project-id.supabase.co'
export const SUPABASE_ANON_KEY = '' // e.g., 'eyJhbGciOi...public-anon-key...'

/**
 * Optional: Quick helper that returns whether Supabase was configured.
 */
export function hasSupabaseConfig(): boolean {
  return Boolean(SUPABASE_URL && SUPABASE_ANON_KEY)
}
