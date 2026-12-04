import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase } from './supabase'
import { useAuth } from './auth'

// Every signed-in member who has Forgd open joins one realtime presence channel.
// Only the member's id is shared; names and locations come from their profile.
const PresenceCtx = createContext<Set<string>>(new Set())

export function PresenceProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth()
  const [online, setOnline] = useState<Set<string>>(new Set())
  const id = profile?.id

  useEffect(() => {
    if (!id) return
    const ch = supabase.channel('forge-online', { config: { presence: { key: id } } })
    ch.on('presence', { event: 'sync' }, () => setOnline(new Set(Object.keys(ch.presenceState()))))
      .subscribe((status) => { if (status === 'SUBSCRIBED') ch.track({ at: Date.now() }) })
    return () => { supabase.removeChannel(ch) }
  }, [id])

  // Always count yourself, even before the channel connects.
  const value = id && !online.has(id) ? new Set([...online, id]) : online
  return <PresenceCtx.Provider value={value}>{children}</PresenceCtx.Provider>
}

export const useOnline = () => useContext(PresenceCtx)
