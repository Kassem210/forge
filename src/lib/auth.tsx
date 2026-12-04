import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { configured, supabase } from './supabase'
import type { Profile } from './types'
import { primeProfile } from './util'

type Ctx = {
  session: Session | null
  profile: Profile | null
  loading: boolean
  error: string | null
  refresh: () => Promise<void>
  signOut: () => Promise<void>
}
const AuthCtx = createContext<Ctx>({ session: null, profile: null, loading: true, error: null, refresh: async () => {}, signOut: async () => {} })

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(configured)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(async (s: Session | null) => {
    if (!s) { setProfile(null); setError(null); setLoading(false); return }
    const { data, error: err } = await supabase.from('profiles').select('*').eq('id', s.user.id).maybeSingle()
    if (err) setError(err.message)
    else if (!data) setError('No profile was found for this account. The database setup (supabase/schema.sql) may not have been run when this account was created.')
    else setError(null)
    if (data) primeProfile(data as Profile)
    setProfile((data as Profile) || null)
    setLoading(false)
  }, [])

  useEffect(() => {
    if (!configured) return
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); load(data.session) })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s)
      // Defer the query so it doesn't run inside the auth callback.
      setTimeout(() => load(s), 0)
    })
    return () => sub.subscription.unsubscribe()
  }, [load])

  const refresh = useCallback(async () => {
    const { data } = await supabase.auth.getSession()
    await load(data.session)
  }, [load])

  const signOut = useCallback(async () => { await supabase.auth.signOut(); setProfile(null); setSession(null); setError(null) }, [])

  return <AuthCtx.Provider value={{ session, profile, loading, error, refresh, signOut }}>{children}</AuthCtx.Provider>
}

export const useAuth = () => useContext(AuthCtx)
