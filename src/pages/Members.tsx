import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Search } from 'lucide-react'
import { Avatar } from '../components/Avatar'
import { MemberActions } from '../components/MemberActions'
import { supabase } from '../lib/supabase'
import type { Profile } from '../lib/types'
import { displayName, primeProfile } from '../lib/util'
import { useAuth } from '../lib/auth'
import { useConnections } from '../lib/connections'
import { OgBadge } from '../components/OgBadge'

export default function Members() {
  const { profile } = useAuth()
  const [all, setAll] = useState<Profile[] | null>(null)
  const [q, setQ] = useState('')
  const [tag, setTag] = useState<string | null>(null)
  const conns = useConnections()

  useEffect(() => {
    supabase.from('profiles').select('*').eq('status', 'member').eq('onboarded', true).order('created_at', { ascending: false }).limit(1000)
      .then(({ data }) => { const rows = (data || []) as Profile[]; rows.forEach(primeProfile); setAll(rows) })
  }, [])

  const tags = useMemo(() => {
    const c: Record<string, number> = {}
    all?.forEach((p) => p.tags?.forEach((t) => { const k = t.toLowerCase(); c[k] = (c[k] || 0) + 1 }))
    return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 14)
  }, [all])

  const list = useMemo(() => {
    const s = q.trim().toLowerCase()
    return (all || []).filter((p) => p.id !== profile?.id)
      .filter((p) => !tag || p.tags?.some((t) => t.toLowerCase() === tag))
      .filter((p) => !s || [p.full_name, p.username, p.headline, p.building, p.location, ...(p.tags || [])].join(' ').toLowerCase().includes(s))
  }, [all, q, tag, profile])

  const incoming = (all || []).filter((p) => conns.map[p.id]?.status === 'pending' && !conns.map[p.id].outgoing)

  return (
    <div className="page wide">
      <div className="page-head"><div><h1>Members</h1><p>Find co-founders, collaborators and people in your niche.</p></div></div>
      {incoming.length > 0 && (
        <div className="card stack" style={{ marginBottom: 20 }}>
          <b>Connection requests</b>
          {incoming.map((p) => (
            <div key={p.id} className="row wrap">
              <Link to={`/app/u/${p.username}`} className="row" style={{ flex: 1 }}><Avatar p={p} size={40} /><div><b>{displayName(p)}</b> <OgBadge n={p.member_number} /><div className="muted" style={{ fontSize: 14 }}>{p.headline}</div></div></Link>
              <button className="btn btn-tan btn-sm" onClick={() => conns.accept(p.id)}>Accept</button>
              <button className="btn btn-ghost btn-sm" onClick={() => conns.remove(p.id)}>Ignore</button>
            </div>
          ))}
        </div>
      )}
      <div className="row" style={{ position: 'relative', marginBottom: 14 }}>
        <Search size={18} style={{ position: 'absolute', left: 14, color: 'var(--mute)' }} />
        <input className="input" style={{ paddingLeft: 42 }} type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, niche, skill or what they're building" aria-label="Search members" />
      </div>
      {tags.length > 0 && (
        <div className="tabs" style={{ marginBottom: 20 }}>
          <button className={!tag ? 'on' : ''} onClick={() => setTag(null)}>All</button>
          {tags.map(([t, n]) => <button key={t} className={tag === t ? 'on' : ''} onClick={() => setTag(tag === t ? null : t)}>{t} <span className="muted">{n}</span></button>)}
        </div>
      )}
      {all === null ? <div className="center"><div className="spin" /></div> : !list.length ? (
        <div className="card empty"><h3>{all.length > 1 ? 'No one matches that' : 'You’re early'}</h3><p>{all.length > 1 ? 'Try another search.' : 'New members appear here as they’re approved.'}</p></div>
      ) : (
        <div className="grid-cards">
          {list.map((p) => (
            <div className="card member" key={p.id}>
              <Link to={`/app/u/${p.username}`} className="row" style={{ gap: 12 }}>
                <Avatar p={p} size={52} />
                <div style={{ overflow: 'hidden' }}><b style={{ fontSize: 17 }}>{displayName(p)}</b> <OgBadge n={p.member_number} /><div className="muted" style={{ fontSize: 14, lineHeight: 1.35 }}>{p.headline}</div></div>
              </Link>
              {p.building && <div style={{ fontSize: 15, color: 'var(--ink-2)' }}><span className="mono">Building</span><br />{p.building}</div>}
              {!!p.tags?.length && <div className="tags">{p.tags.slice(0, 5).map((t) => <span className="tag" key={t}>{t}</span>)}</div>}
              <div style={{ marginTop: 'auto' }}>
                <MemberActions size="sm" p={p} conn={conns.map[p.id]} onConnect={() => conns.connect(p.id)} onAccept={() => conns.accept(p.id)} onRemove={() => conns.remove(p.id)} />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
