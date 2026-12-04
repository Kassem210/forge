import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import { supabase } from './supabase'
import type { Conversation, Message } from './types'
import { useAuth } from './auth'

type Inbox = { convs: Conversation[]; loaded: boolean; reload: () => void; onMessage: (fn: (m: Message) => void) => () => void }
const Ctx = createContext<Inbox>({ convs: [], loaded: false, reload: () => {}, onMessage: () => () => {} })

// One realtime subscription for the whole app: keeps the inbox and unread
// counts fresh and lets an open thread listen for its own messages.
export function InboxProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth()
  const [convs, setConvs] = useState<Conversation[]>([])
  const [loaded, setLoaded] = useState(false)
  const listeners = useRef(new Set<(m: Message) => void>())
  const timer = useRef<number | undefined>(undefined)

  const reload = useCallback(() => {
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(async () => {
      const { data } = await supabase.rpc('my_conversations')
      if (data) setConvs(data as Conversation[])
      setLoaded(true)
    }, 150)
  }, [])

  useEffect(() => {
    if (!profile) return
    reload()
    const ch = supabase
      .channel('inbox-' + profile.id)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'messages' }, (p) => {
        listeners.current.forEach((fn) => fn(p.new as Message))
        reload()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'conversation_members', filter: `user_id=eq.${profile.id}` }, reload)
      .subscribe()
    const onFocus = () => reload()
    window.addEventListener('focus', onFocus)
    return () => { supabase.removeChannel(ch); window.removeEventListener('focus', onFocus) }
  }, [profile, reload])

  const onMessage = useCallback((fn: (m: Message) => void) => { listeners.current.add(fn); return () => { listeners.current.delete(fn) } }, [])
  return <Ctx.Provider value={{ convs, loaded, reload, onMessage }}>{children}</Ctx.Provider>
}
export const useInbox = () => useContext(Ctx)
