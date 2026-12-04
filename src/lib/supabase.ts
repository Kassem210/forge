import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

export const configured = Boolean(url && key)

// When the backend isn't configured yet the landing page still works;
// app pages show a setup screen instead of calling this client.
export const supabase: SupabaseClient = createClient(
  url || 'https://not-configured.supabase.co',
  key || 'not-configured',
  { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } },
)
