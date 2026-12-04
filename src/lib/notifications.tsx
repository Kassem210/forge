import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { supabase } from './supabase'
import { useAuth } from './auth'

export type Note = {
  id: string; user_id: string; actor_id: string | null
  type: 'like' | 'comment' | 'connect_request' | 'connect_accept' | 'approved' | 'invite_joined' | 'application'
  post_id: string | null; body: string | null; created_at: string; read_at: string | null
}
type Ctx = { notes: Note[]; unread: number; loaded: boolean; markAllRead: () => Promise<void>; clear: (id: string) => Promise<void> }
const NotesCtx = createContext<Ctx>({ notes: [], unread: 0, loaded: false, markAllRead: async () => {}, clear: async () => {} })

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { profile } = useAuth()
  const [notes, setNotes] = useState<Note[]>([])
  const [loaded, setLoaded] = useState(false)

  const load = useCallback(async () => {
    if (!profile) return
    const { data } = await supabase.from('notifications').select('*').eq('user_id', profile.id).order('created_at', { ascending: false }).limit(60)
    setNotes((data || []) as Note[]); setLoaded(true)
  }, [profile])

  useEffect(() => {
    if (!profile) return
    load()
    const ch = supabase.channel('notes-' + profile.id)
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${profile.id}` },
        (p) => setNotes((x) => [p.new as Note, ...x.filter((n) => n.id !== (p.new as Note).id)].slice(0, 60)))
      .subscribe()
    window.addEventListener('focus', load)
    return () => { supabase.removeChannel(ch); window.removeEventListener('focus', load) }
  }, [profile, load])

  const markAllRead = useCallback(async () => {
    if (!profile || !notes.some((n) => !n.read_at)) return
    const now = new Date().toISOString()
    setNotes((x) => x.map((n) => (n.read_at ? n : { ...n, read_at: now })))
    await supabase.from('notifications').update({ read_at: now }).eq('user_id', profile.id).is('read_at', null)
  }, [profile, notes])

  const clear = useCallback(async (id: string) => {
    setNotes((x) => x.filter((n) => n.id !== id))
    await supabase.from('notifications').delete().eq('id', id)
  }, [])

  const unread = notes.filter((n) => !n.read_at).length
  return <NotesCtx.Provider value={{ notes, unread, loaded, markAllRead, clear }}>{children}</NotesCtx.Provider>
}
export const useNotifications = () => useContext(NotesCtx)
