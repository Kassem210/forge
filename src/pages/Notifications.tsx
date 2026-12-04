import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Bell, Check, Flame, MessageCircle, PartyPopper, ShieldCheck, UserPlus, X } from 'lucide-react'
import { Avatar } from '../components/Avatar'
import { useNotifications, type Note } from '../lib/notifications'
import type { Profile } from '../lib/types'
import { displayName, getProfiles, timeAgo } from '../lib/util'

const ICON = { like: Flame, comment: MessageCircle, connect_request: UserPlus, connect_accept: Check, approved: PartyPopper, invite_joined: PartyPopper, application: ShieldCheck }

function describe(n: Note, who: string) {
  switch (n.type) {
    case 'like': return <><b>{who}</b> fired up your post.</>
    case 'comment': return <><b>{who}</b> commented: “{n.body}”</>
    case 'connect_request': return <><b>{who}</b> wants to connect.</>
    case 'connect_accept': return <><b>{who}</b> accepted your connection request.</>
    case 'approved': return <><b>You're in.</b> Welcome to Forgd. Say hi to the community.</>
    case 'invite_joined': return <><b>{who}</b> joined Forgd from your invite.</>
    case 'application': return <><b>{who}</b> applied to join.</>
  }
}
function href(n: Note, actor?: Profile) {
  if (n.type === 'like' || n.type === 'comment') return n.post_id ? `/app/p/${n.post_id}` : '/app/feed'
  if (n.type === 'approved') return '/app/feed'
  if (n.type === 'application') return '/app/admin'
  if (n.type === 'connect_request') return '/app/members'
  return actor?.username ? `/app/u/${actor.username}` : '/app/members'
}

export default function Notifications() {
  const { notes, loaded, markAllRead, clear } = useNotifications()
  const [people, setPeople] = useState<Record<string, Profile>>({})
  // Remember which were unread when the page opened, so they stay highlighted after marking read.
  const fresh = useRef<Set<string> | null>(null)
  if (loaded && fresh.current === null) fresh.current = new Set(notes.filter((n) => !n.read_at).map((n) => n.id))

  useEffect(() => { getProfiles(notes.map((n) => n.actor_id || '').filter(Boolean)).then(setPeople) }, [notes])
  useEffect(() => { if (loaded) { const t = window.setTimeout(markAllRead, 800); return () => window.clearTimeout(t) } }, [loaded, markAllRead])

  return (
    <div className="page">
      <div className="page-head"><div><h1>Notifications</h1><p>Likes, comments, connections and invites.</p></div></div>
      {!loaded ? <div className="center"><div className="spin" /></div> : !notes.length ? (
        <div className="card empty"><Bell size={28} aria-hidden="true" /><h3>Nothing yet</h3><p>Post something or connect with a few members, and activity will show up here.</p></div>
      ) : (
        <ul className="notes card">
          {notes.map((n) => {
            const a = n.actor_id ? people[n.actor_id] : undefined
            const I = ICON[n.type]
            return (
              <li key={n.id} className={fresh.current?.has(n.id) ? 'new' : ''}>
                <Link to={href(n, a)} className="note-link">
                  <span className="note-av">{a ? <Avatar p={a} size={42} /> : <span className="note-sys"><I size={20} /></span>}<span className={'note-ic t-' + n.type}><I size={12} /></span></span>
                  <span className="note-txt">{describe(n, displayName(a))}<small className="muted">{timeAgo(n.created_at)}</small></span>
                </Link>
                <button className="act" onClick={() => clear(n.id)} aria-label="Remove notification" title="Remove"><X size={16} /></button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
