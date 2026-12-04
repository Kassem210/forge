import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { useAuth } from './auth'

export type Conn = { status: 'pending' | 'accepted'; outgoing: boolean }

export function useConnections() {
  const { profile } = useAuth()
  const [map, setMap] = useState<Record<string, Conn>>({})
  const load = useCallback(async () => {
    if (!profile) return
    const { data } = await supabase.from('connections').select('*').or(`requester_id.eq.${profile.id},addressee_id.eq.${profile.id}`)
    const m: Record<string, Conn> = {}
    data?.forEach((c) => {
      const outgoing = c.requester_id === profile.id
      m[outgoing ? c.addressee_id : c.requester_id] = { status: c.status, outgoing }
    })
    setMap(m)
  }, [profile])
  useEffect(() => { load() }, [load])

  const connect = async (id: string) => {
    setMap((m) => ({ ...m, [id]: { status: 'pending', outgoing: true } }))
    const { error } = await supabase.from('connections').insert({ requester_id: profile!.id, addressee_id: id })
    if (error) load()
  }
  const accept = async (id: string) => {
    setMap((m) => ({ ...m, [id]: { status: 'accepted', outgoing: false } }))
    const { error } = await supabase.from('connections').update({ status: 'accepted' }).eq('requester_id', id).eq('addressee_id', profile!.id)
    if (error) load()
  }
  const remove = async (id: string) => {
    setMap((m) => { const n = { ...m }; delete n[id]; return n })
    await supabase.from('connections').delete().or(`and(requester_id.eq.${profile!.id},addressee_id.eq.${id}),and(requester_id.eq.${id},addressee_id.eq.${profile!.id})`)
  }
  return { map, connect, accept, remove, reload: load }
}
