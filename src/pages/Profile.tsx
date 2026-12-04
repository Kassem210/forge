import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Globe, MapPin, Pencil } from 'lucide-react'
import { Avatar } from '../components/Avatar'
import { MemberActions } from '../components/MemberActions'
import { PostList } from '../components/PostList'
import { supabase } from '../lib/supabase'
import type { Profile } from '../lib/types'
import { displayName, safeUrl } from '../lib/util'
import { useAuth } from '../lib/auth'
import { useConnections } from '../lib/connections'
import { usePosts } from '../lib/posts'
import { OgBadge } from '../components/OgBadge'
import { ReportButton } from '../components/Report'

function Posts({ id }: { id: string }) {
  const feed = usePosts({ authorId: id })
  return <div className="stack"><PostList feed={feed} empty="No posts yet." /></div>
}

export default function ProfilePage() {
  const { username } = useParams()
  const { profile: me } = useAuth()
  const [p, setP] = useState<Profile | null | undefined>(undefined)
  const [count, setCount] = useState(0)
  const conns = useConnections()

  useEffect(() => {
    setP(undefined)
    supabase.from('profiles').select('*').eq('username', username || '').maybeSingle().then(({ data }) => setP((data as Profile) || null))
  }, [username])
  useEffect(() => {
    if (!p) return
    supabase.from('connections').select('*', { count: 'exact', head: true }).eq('status', 'accepted').or(`requester_id.eq.${p.id},addressee_id.eq.${p.id}`).then(({ count }) => setCount(count || 0))
  }, [p])

  if (p === undefined) return <div className="center"><div className="spin" /></div>
  if (p === null) return <div className="page"><div className="card empty"><h3>Member not found</h3><p><Link to="/app/members">Browse members</Link></p></div></div>
  const mine = p.id === me?.id
  const site = safeUrl(p.website)
  return (
    <div className="page">
      <div className="cover" style={p.cover_url ? { backgroundImage: `url("${p.cover_url}")` } : undefined} />
      <div className="prof-head">
        <Avatar p={p} size={112} />
      </div>
      <div className="stack" style={{ padding: '14px 20px 0' }}>
        <div><div className="row wrap" style={{ gap: 12 }}><h1 style={{ fontSize: 'clamp(28px,3.4vw,38px)' }}>{displayName(p)}</h1><OgBadge n={p.member_number} large /></div><div className="muted">@{p.username}{p.member_number ? <> · Member #{p.member_number}</> : null}</div></div>
        {p.headline && <p style={{ fontSize: 19, margin: 0 }}>{p.headline}</p>}
        <div className="row wrap muted" style={{ fontSize: 15, gap: 16 }}>
          {p.location && <span className="row" style={{ gap: 6 }}><MapPin size={15} />{p.location}</span>}
          {site && <a className="row" style={{ gap: 6, color: '#9db2ff' }} href={site} target="_blank" rel="noopener noreferrer"><Globe size={15} />{site.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '')}</a>}
          <span>{count} {count === 1 ? 'connection' : 'connections'}</span>
        </div>
        {mine ? <Link className="btn btn-line" to="/app/settings" style={{ alignSelf: 'flex-start' }}><Pencil size={16} />Edit profile</Link>
          : <MemberActions p={p} conn={conns.map[p.id]} onConnect={() => conns.connect(p.id)} onAccept={() => conns.accept(p.id)} onRemove={() => conns.remove(p.id)} />}
        {!mine && <div><ReportButton type="member" id={p.id} className="btn btn-ghost btn-sm report-member" iconSize={15}>Report</ReportButton></div>}
      </div>
      <div className="grid2" style={{ marginTop: 24 }}>
        {p.building && <div className="card kv"><span className="mono">Building</span><div>{p.building}</div></div>}
        {p.dream && <div className="card kv" style={{ borderColor: 'rgba(255,138,26,.35)' }}><span className="mono" style={{ color: 'var(--tan)' }}>The dream</span><div>{p.dream}</div></div>}
      </div>
      {p.bio && <div className="card kv" style={{ marginTop: 16 }}><span className="mono">About</span><div style={{ whiteSpace: 'pre-wrap' }}>{p.bio}</div></div>}
      {!!p.tags?.length && <div className="row wrap" style={{ marginTop: 16, gap: 6 }}>{p.tags.map((t) => <span className="tag" key={t}>{t}</span>)}</div>}
      <h2 style={{ fontSize: 22, margin: '36px 0 14px' }}>Posts</h2>
      <Posts id={p.id} />
    </div>
  )
}
