import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Avatar } from './Avatar'
import { OgBadge } from './OgBadge'
import { reasonLabel } from './Report'
import { supabase } from '../lib/supabase'
import type { Profile } from '../lib/types'
import { displayName, getProfiles, timeAgo } from '../lib/util'
import { useToast } from '../lib/toast'

type Report = {
  id: string; reporter_id: string; target_type: 'post' | 'comment' | 'member'; target_id: string; target_user: string | null
  reason: string; details: string | null; snapshot: string | null; snapshot_media: string | null; status: string; created_at: string
}
type Group = { key: string; type: Report['target_type']; id: string; user: string | null; reports: Report[] }

/** Open reports, grouped so several reports about the same thing are handled once. */
export function AdminReports({ onCount }: { onCount: (n: number) => void }) {
  const toast = useToast()
  const [groups, setGroups] = useState<Group[] | null>(null)
  const [people, setPeople] = useState<Record<string, Profile>>({})
  const [busy, setBusy] = useState<string | null>(null)

  const load = useCallback(async () => {
    const { data, error } = await supabase.from('reports').select('*').eq('status', 'open').order('created_at', { ascending: false }).limit(500)
    if (error) { toast(error.message); setGroups([]); return }
    const rows = (data || []) as Report[]
    const map = new Map<string, Group>()
    for (const r of rows) {
      const key = r.target_type + ':' + r.target_id
      const g = map.get(key) || { key, type: r.target_type, id: r.target_id, user: r.target_user, reports: [] }
      g.reports.push(r); map.set(key, g)
    }
    setPeople(await getProfiles(rows.flatMap((r) => [r.reporter_id, r.target_user || ''])))
    const list = [...map.values()].sort((a, b) => b.reports.length - a.reports.length)
    setGroups(list); onCount(list.length)
  }, [toast, onCount])
  useEffect(() => { load() }, [load])

  async function close(g: Group, status: 'actioned' | 'dismissed', msg: string) {
    const { data: s } = await supabase.auth.getUser()
    const { error } = await supabase.from('reports').update({ status, resolved_at: new Date().toISOString(), resolved_by: s.user?.id })
      .eq('target_type', g.type).eq('target_id', g.id).eq('status', 'open')
    if (error) { toast(error.message); return }
    toast(msg)
    setGroups((x) => { const n = (x || []).filter((y) => y.key !== g.key); onCount(n.length); return n })
  }
  async function act(g: Group, what: 'delete' | 'remove' | 'dismiss') {
    const who = g.user ? displayName(people[g.user]) : 'this member'
    if (what === 'remove' && !window.confirm(`Remove ${who} from Forgd? They lose access straight away.`)) return
    setBusy(g.key)
    let error = null
    if (what === 'delete') ({ error } = await supabase.from(g.type === 'post' ? 'posts' : 'comments').delete().eq('id', g.id))
    if (what === 'remove' && g.user) ({ error } = await supabase.from('profiles').update({ status: 'rejected' }).eq('id', g.user))
    if (error) toast(error.message)
    else await close(g, what === 'dismiss' ? 'dismissed' : 'actioned', what === 'dismiss' ? 'Dismissed.' : what === 'delete' ? `${g.type === 'post' ? 'Post' : 'Comment'} deleted.` : `${who} removed.`)
    setBusy(null)
  }

  if (groups === null) return <div className="center"><div className="spin" /></div>
  if (!groups.length) return <div className="card empty"><h3>No open reports</h3><p>When members report a post, comment or person, it shows up here.</p></div>
  return (
    <div className="stack">
      {groups.map((g) => {
        const target = g.user ? people[g.user] : undefined
        const first = g.reports[g.reports.length - 1]
        return (
          <div className="card stack rep-card" key={g.key}>
            <div className="row wrap" style={{ gap: 8 }}>
              <span className="tag tag-tan">{g.type === 'member' ? 'Member' : g.type === 'post' ? 'Post' : 'Comment'}</span>
              {[...new Set(g.reports.map((r) => r.reason))].map((r) => <span className="tag" key={r}>{reasonLabel(r)}</span>)}
              <span className="muted" style={{ fontSize: 14, marginLeft: 'auto' }}>{g.reports.length} report{g.reports.length === 1 ? '' : 's'} · first {timeAgo(first.created_at)}</span>
            </div>
            <div className="row">
              <Avatar p={target} size={40} />
              <div style={{ flex: 1 }}>
                {target ? <Link to={`/app/u/${target.username}`}><b>{displayName(target)}</b></Link> : <b>Deleted account</b>} <OgBadge n={target?.member_number} />
                {target && <div className="muted" style={{ fontSize: 14 }}>@{target.username}{target.status !== 'member' ? ' · no longer a member' : ''}</div>}
              </div>
            </div>
            {(g.reports[0].snapshot || g.reports[0].snapshot_media) && (
              <blockquote className="rep-quote">
                {g.reports[0].snapshot}
                {g.reports[0].snapshot_media && (/\.(mp4|mov|webm)(\?|$)/i.test(g.reports[0].snapshot_media)
                  ? <video src={g.reports[0].snapshot_media} controls preload="metadata" />
                  : <img src={g.reports[0].snapshot_media} alt="Reported media" />)}
              </blockquote>
            )}
            <ul className="muted" style={{ margin: 0, paddingLeft: 18, fontSize: 14 }}>
              {g.reports.map((r) => (
                <li key={r.id}>{displayName(people[r.reporter_id])}: {reasonLabel(r.reason)}{r.details ? <> — “{r.details}”</> : null}</li>
              ))}
            </ul>
            <div className="row wrap">
              {g.type !== 'member' && <button className="btn btn-danger-solid btn-sm" disabled={busy === g.key} onClick={() => act(g, 'delete')}>Delete {g.type}</button>}
              {target?.status === 'member' && !target.is_admin && <button className="btn btn-ghost btn-sm btn-danger" disabled={busy === g.key} onClick={() => act(g, 'remove')}>Remove member</button>}
              <button className="btn btn-line btn-sm" disabled={busy === g.key} onClick={() => act(g, 'dismiss')}>Dismiss</button>
            </div>
          </div>
        )
      })}
    </div>
  )
}
