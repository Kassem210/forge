import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, X } from 'lucide-react'
import { Avatar } from './Avatar'
import { OgBadge } from './OgBadge'
import { InviteCard, INVITED_KEY } from './InviteCard'
import { useAuth } from '../lib/auth'
import { useConnections } from '../lib/connections'
import { supabase } from '../lib/supabase'
import type { Profile } from '../lib/types'
import { displayName, primeProfile } from '../lib/util'

const HIDE_KEY = 'forgd_getstarted_hidden'
const get = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }

/** New-member checklist plus people to connect with. Shows at the top of the feed until done or dismissed. */
export function GetStarted({ postsKey }: { postsKey: number }) {
  const { profile } = useAuth()
  const conns = useConnections()
  const [hidden, setHidden] = useState(get(HIDE_KEY) === '1')
  const [posted, setPosted] = useState<boolean | null>(null)
  const [members, setMembers] = useState<Profile[] | null>(null)
  const [invited, setInvited] = useState(get(INVITED_KEY) === '1')

  useEffect(() => {
    if (!profile) return
    supabase.from('posts').select('id', { count: 'exact', head: true }).eq('author_id', profile.id).then(({ count }) => setPosted((count || 0) > 0))
  }, [profile, postsKey])
  useEffect(() => {
    supabase.from('profiles').select('*').eq('status', 'member').eq('onboarded', true).order('created_at', { ascending: false }).limit(300)
      .then(({ data }) => { const rows = (data || []) as Profile[]; rows.forEach(primeProfile); setMembers(rows) })
  }, [])
  useEffect(() => { const f = () => setInvited(get(INVITED_KEY) === '1'); window.addEventListener('focus', f); return () => window.removeEventListener('focus', f) }, [])

  const connCount = Object.keys(conns.map).length
  const suggestions = useMemo(() => {
    if (!profile || !members) return []
    const mine = new Set((profile.tags || []).map((t) => t.toLowerCase()))
    const city = profile.location?.split(',')[0].trim().toLowerCase()
    return members
      .filter((m) => m.id !== profile.id && !conns.map[m.id])
      .map((m) => ({ m, score: (m.tags || []).filter((t) => mine.has(t.toLowerCase())).length * 2 + (city && m.location?.toLowerCase().includes(city) ? 1 : 0) + (m.avatar_url ? 0.5 : 0) }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 4).map((x) => x.m)
  }, [profile, members, conns.map])

  if (!profile) return null
  const steps = [
    { done: !!profile.avatar_url, label: 'Add a profile photo', to: '/app/settings' },
    { done: !!(profile.headline && profile.location), label: 'Add a headline and your city (puts you on the Live globe)', to: '/app/settings' },
    { done: !!posted, label: 'Share your first post: what are you building this week?', to: '#composer' },
    { done: connCount >= 3, label: `Connect with 3 members (${Math.min(connCount, 3)}/3)`, to: '/app/members' },
    { done: invited, label: 'Invite someone who belongs here', to: '#invite' },
  ]
  const done = steps.filter((s) => s.done).length
  const allDone = done === steps.length
  const showChecklist = !hidden && !allDone && posted !== null
  const showPeople = connCount < 5 && suggestions.length > 0

  if (!showChecklist && !showPeople) return null
  return (
    <div className="stack" style={{ gap: 16 }}>
      {showChecklist && (
        <section className="card stack getstarted" aria-label="Get started">
          <div className="row" style={{ gap: 12 }}>
            <div style={{ flex: 1 }}>
              <h2 style={{ fontSize: 20 }}>Get set up on Forgd</h2>
              <p className="muted" style={{ margin: '4px 0 0', fontSize: 15 }}>{done} of {steps.length} done. Complete profiles get far more connections.</p>
            </div>
            <button className="btn btn-ghost btn-icon" onClick={() => { try { localStorage.setItem(HIDE_KEY, '1') } catch { /* ignore */ } setHidden(true) }} aria-label="Hide checklist" title="Hide"><X size={18} /></button>
          </div>
          <div className="bar" aria-hidden="true"><span style={{ width: `${(done / steps.length) * 100}%` }} /></div>
          <ul className="gs-steps">
            {steps.map((s) => (
              <li key={s.label} className={s.done ? 'done' : ''}>
                <span className="tick" aria-hidden="true">{s.done && <Check size={14} />}</span>
                {s.done ? <span>{s.label}</span>
                  : s.to.startsWith('#') ? <a href={s.to} onClick={(e) => { e.preventDefault(); document.querySelector(s.to === '#composer' ? '.composer textarea, .composer' : '.invite-card input')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); (document.querySelector(s.to === '#composer' ? '.composer textarea' : '.invite-card input') as HTMLElement | null)?.focus() }}>{s.label}</a>
                  : <Link to={s.to}>{s.label}</Link>}
                <span className="sr-only">{s.done ? ' (done)' : ''}</span>
              </li>
            ))}
          </ul>
          {!invited && <InviteCard compact />}
        </section>
      )}
      {showPeople && (
        <section className="card" aria-label="People to know">
          <h2 className="h3" style={{ marginBottom: 12 }}>People to know</h2>
          <ul className="suggest">
            {suggestions.map((m) => (
              <li key={m.id}>
                <Link to={`/app/u/${m.username}`} className="row" style={{ gap: 10, flex: 1, minWidth: 0 }}>
                  <Avatar p={m} size={44} />
                  <span style={{ minWidth: 0 }}><b>{displayName(m)} <OgBadge n={m.member_number} /></b><small className="muted">{m.headline || m.location || '@' + m.username}</small></span>
                </Link>
                <button className="btn btn-line btn-sm" onClick={() => conns.connect(m.id)}>Connect</button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
