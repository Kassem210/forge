import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Trash2 } from 'lucide-react'
import { Avatar } from './Avatar'
import { supabase } from '../lib/supabase'
import type { Comment, Profile } from '../lib/types'
import { displayName, getProfiles, timeAgo } from '../lib/util'
import { useAuth } from '../lib/auth'
import { useToast } from '../lib/toast'
import { OgBadge } from './OgBadge'
import { ReportButton } from './Report'

export function Comments({ postId, onCount }: { postId: string; onCount: (delta: number) => void }) {
  const { profile } = useAuth()
  const toast = useToast()
  const [items, setItems] = useState<Comment[] | null>(null)
  const [people, setPeople] = useState<Record<string, Profile>>({})
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let live = true
    supabase.from('comments').select('*').eq('post_id', postId).order('created_at').limit(200).then(async ({ data }) => {
      const rows = (data || []) as Comment[]
      const p = await getProfiles(rows.map((r) => r.author_id))
      if (live) { setPeople(p); setItems(rows) }
    })
    return () => { live = false }
  }, [postId])

  async function send(e: FormEvent) {
    e.preventDefault()
    const body = text.trim(); if (!body || !profile) return
    setBusy(true)
    const { data, error } = await supabase.from('comments').insert({ post_id: postId, author_id: profile.id, body }).select().single()
    setBusy(false)
    if (error) { toast('Could not post your comment.'); return }
    setText(''); setPeople((p) => ({ ...p, [profile.id]: profile })); setItems((x) => [...(x || []), data as Comment]); onCount(1)
  }
  async function del(id: string) {
    const { error } = await supabase.from('comments').delete().eq('id', id)
    if (error) { toast('Could not delete.'); return }
    setItems((x) => (x || []).filter((c) => c.id !== id)); onCount(-1)
  }

  return (
    <div className="comments">
      {items === null && <div className="spin" style={{ width: 20, height: 20, alignSelf: 'center' }} />}
      {items?.map((c) => {
        const a = people[c.author_id]
        return (
          <div className="cmt" key={c.id}>
            <Link to={`/app/u/${a?.username}`}><Avatar p={a} size={32} /></Link>
            <div className="b">
              <b>{displayName(a)}</b> <OgBadge n={a?.member_number} /><small className="muted">{timeAgo(c.created_at)}</small>
              <p>{c.body}</p>
            </div>
            {c.author_id !== profile?.id && <ReportButton type="comment" id={c.id} iconSize={14} />}
            {(c.author_id === profile?.id || profile?.is_admin) && <button className="act" onClick={() => del(c.id)} aria-label="Delete comment"><Trash2 size={14} /></button>}
          </div>
        )
      })}
      <form className="row" onSubmit={send}>
        <Avatar p={profile} size={32} />
        <input className="input" value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a comment" maxLength={2000} style={{ borderRadius: 999, padding: '9px 16px' }} />
        <button className="btn btn-blue btn-sm" disabled={busy || !text.trim()}>Post</button>
      </form>
    </div>
  )
}
