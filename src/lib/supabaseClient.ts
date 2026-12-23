import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

const rawUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
const rawAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

const supabaseUrl = rawUrl?.trim() || ''
const supabaseAnonKey = rawAnonKey?.trim() || ''

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

/**
 * True only when both client-safe Supabase environment variables are present
 * and the URL is well-formed. Private keys (service_role, data.gov.in, OpenAQ)
 * must NEVER be configured via VITE_ variables or read in browser code.
 */
export const isSupabaseConfigured: boolean =
  Boolean(supabaseUrl && supabaseAnonKey) && isValidHttpUrl(supabaseUrl)

/**
 * Shared Supabase client instance, or `null` when Supabase is not configured.
 * Callers must check `supabase` / `isSupabaseConfigured` so the app runs
 * cleanly in unconfigured mode without crashing.
 */
export const supabase: SupabaseClient<Database> | null = isSupabaseConfigured
  ? createClient<Database>(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null
