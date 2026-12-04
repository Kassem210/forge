import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, ImagePlus, Lock, MessageSquarePlus, Send, UserPlus, Users, X } from 'lucide-react'
import { Avatar } from '../components/Avatar'
import { Modal } from '../components/Modal'
import { supabase } from '../lib/supabase'
import type { Conversation, Message, MiniProfile, Profile } from '../lib/types'
import { displayName, errMsg, timeAgo, uploadFile } from '../lib/util'
import { useAuth } from '../lib/auth'
import { useInbox } from '../lib/inbox'
import { useToast } from '../lib/toast'

const others = (c: Conversation, me?: string) => c.members.filter((m) => m.id !== me)
const titleOf = (c: Conversation, me?: string) =>
  c.is_group ? c.name || 'Group' : displayName(others(c, me)[0])

function ConvIcon({ c, me, size = 44 }: { c: Conversation; me?: string; size?: number }) {
  if (!c.is_group) return <Avatar p={others(c, me)[0]} size={size} />
  return <span className="av" style={{ width: size, height: size, background: 'var(--blue)', fontSize: size * 0.4 }}><Users size={size * 0.45} /></span>
}

function PeoplePicker({ multi, exclude, onDone, cta }: { multi: boolean; exclude: string[]; onDone: (ids: string[], name: string) => Promise<void>; cta: string }) {
  const [people, setPeople] = useState<Profile[] | null>(null)
  const [q, setQ] = useState('')
  const [sel, setSel] = useState<string[]>([])
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  useEffect(() => {
    supabase.from('profiles').select('*').eq('status', 'member').eq('onboarded', true).order('full_name').limit(1000)
      .then(({ data }) => setPeople(((data || []) as Profile[]).filter((p) => !exclude.includes(p.id))))
  }, [exclude])
  const list = (people || []).filter((p) => [p.full_name, p.username, p.headline].join(' ').toLowerCase().includes(q.toLowerCase()))
  async function go(e: FormEvent) {
    e.preventDefault()
    if (!sel.length) { setErr('Pick at least one person.'); return }
    if (multi && name !== null && !name.trim() && cta === 'Create group') { setErr('Give the group a name.'); return }
    setBusy(true); setErr(null)
    try { await onDone(sel, name) } catch (e) { setErr(errMsg(e)); setBusy(false) }
  }
  return (
    <form onSubmit={go} className="stack" style={{ gap: 12 }}>
      {multi && cta === 'Create group' && <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Group name, e.g. AI founders" maxLength={80} aria-label="Group name" />}
      <input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search members" aria-label="Search members" />
      <div className="pick">
        {people === null && <div className="spin" style={{ alignSelf: 'center' }} />}
        {people && !list.length && <p className="muted" style={{ textAlign: 'center' }}>No members found.</p>}
        {list.map((p) => (
          <label key={p.id}>
            <input type={multi ? 'checkbox' : 'radio'} name="who" checked={sel.includes(p.id)}
              onChange={(e) => setSel(multi ? (e.target.checked ? [...sel, p.id] : sel.filter((x) => x !== p.id)) : [p.id])} />
            <Avatar p={p} size={36} />
            <span style={{ overflow: 'hidden' }}><b>{displayName(p)}</b><br /><small className="muted">{p.headline}</small></span>
          </label>
        ))}
      </div>
      {err && <div className="err">{err}</div>}
      <button className="btn btn-blue" disabled={busy}>{busy ? 'Please wait…' : cta}</button>
    </form>
  )
}

function Thread({ c, onBack }: { c: Conversation; onBack: () => void }) {
  const { profile } = useAuth()
  const { onMessage, reload } = useInbox()
  const toast = useToast()
  const [msgs, setMsgs] = useState<Message[] | null>(null)
  const [people, setPeople] = useState<Record<string, MiniProfile>>({})
  const [text, setText] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [busy, setBusy] = useState(false)
  const [adding, setAdding] = useState(false)
  const body = useRef<HTMLDivElement>(null)
  const pinned = useRef(true)

  useEffect(() => { const m: Record<string, MiniProfile> = {}; c.members.forEach((p) => (m[p.id] = p)); setPeople(m) }, [c.members])

  const markRead = useCallback(async () => {
    if (!profile) return
    await supabase.from('conversation_members').update({ last_read_at: new Date().toISOString() }).eq('conversation_id', c.id).eq('user_id', profile.id)
    reload()
  }, [c.id, profile, reload])

  useEffect(() => {
    let live = true
    setMsgs(null); pinned.current = true
    supabase.from('messages').select('*').eq('conversation_id', c.id).order('created_at', { ascending: false }).limit(150)
      .then(({ data }) => { if (live) setMsgs(((data || []) as Message[]).reverse()) })
    markRead()
    const off = onMessage((m) => {
      if (m.conversation_id !== c.id) return
      setMsgs((x) => (x && !x.some((y) => y.id === m.id) ? [...x, m] : x))
      if (m.sender_id !== profile?.id && document.visibilityState === 'visible') markRead()
    })
    return () => { live = false; off() }
  }, [c.id, onMessage, markRead, profile?.id])

  useEffect(() => { const b = body.current; if (b && pinned.current) b.scrollTop = b.scrollHeight }, [msgs])

  async function send(e?: FormEvent) {
    e?.preventDefault()
    const t = text.trim(); if ((!t && !file) || !profile) return
    setBusy(true)
    try {
      let media_url: string | null = null, media_type: 'image' | 'video' | null = null
      if (file) { const u = await uploadFile('media', profile.id, file); media_url = u.url; media_type = u.type }
      const { data, error } = await supabase.from('messages').insert({ conversation_id: c.id, sender_id: profile.id, body: t || null, media_url, media_type }).select().single()
      if (error) throw error
      pinned.current = true
      setMsgs((x) => (x && !x.some((y) => y.id === data.id) ? [...x, data as Message] : x))
      setText(''); setFile(null); reload()
    } catch (err) { toast(errMsg(err)) }
    setBusy(false)
  }
  function key(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send() }
  }

  const other = !c.is_group ? others(c, profile?.id)[0] : null
  let lastDay = ''
  return (
    <section className="thread" aria-label={titleOf(c, profile?.id)}>
      <header className="thread-head">
        <h1 className="sr-only hide-desktop">Messages</h1>
        <button className="btn btn-ghost btn-icon hide-desktop" onClick={onBack} aria-label="Back to conversations"><ArrowLeft size={20} /></button>
        <ConvIcon c={c} me={profile?.id} size={40} />
        <div style={{ flex: 1, overflow: 'hidden' }}>
          <h2 className="thread-title">{other ? <Link to={`/app/u/${other.username}`}>{displayName(other)}</Link> : titleOf(c, profile?.id)}</h2>
          <div className="muted row" style={{ fontSize: 13, gap: 6 }}><Lock size={12} />{c.is_group ? `${c.members.length} members · private group` : 'Private conversation'}</div>
        </div>
        {c.is_group && <button className="btn btn-line btn-sm" onClick={() => setAdding(true)}><UserPlus size={16} />Add</button>}
      </header>
      <div className="thread-body" ref={body} onScroll={(e) => { const b = e.currentTarget; pinned.current = b.scrollHeight - b.scrollTop - b.clientHeight < 80 }}>
        {msgs === null && <div className="spin" style={{ alignSelf: 'center', margin: 'auto' }} />}
        {msgs && !msgs.length && <div className="empty" style={{ margin: 'auto' }}><h3>Say hello</h3><p>Only the people in this chat can read it.</p></div>}
        {msgs?.map((m, i) => {
          const mine = m.sender_id === profile?.id
          const day = new Date(m.created_at).toDateString()
          const showDay = day !== lastDay; lastDay = day
          const next = msgs[i + 1]
          const lastInRun = !next || next.sender_id !== m.sender_id || new Date(next.created_at).getTime() - new Date(m.created_at).getTime() > 300000
          const firstInRun = i === 0 || msgs[i - 1].sender_id !== m.sender_id || showDay
          return (
            <div key={m.id} style={{ display: 'contents' }}>
              {showDay && <div className="day">{new Date(m.created_at).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })}</div>}
              <div className={'msg' + (mine ? ' me' : '')}>
                {c.is_group && !mine && firstInRun && <small className="muted" style={{ margin: '6px 8px 2px' }}>{displayName(people[m.sender_id])}</small>}
                <div className="bb">
                  {m.media_url && (m.media_type === 'video' ? <video src={m.media_url} controls playsInline preload="metadata" /> : <a href={m.media_url} target="_blank" rel="noopener noreferrer"><img src={m.media_url} alt="Shared image" /></a>)}
                  {m.body}
                </div>
                {lastInRun && <span className="meta">{timeAgo(m.created_at)}</span>}
              </div>
            </div>
          )
        })}
      </div>
      {file && <div className="row" style={{ padding: '8px 16px 0' }}><span className="tag">{file.name}</span><button className="btn btn-ghost btn-icon" onClick={() => setFile(null)} aria-label="Remove attachment"><X size={16} /></button></div>}
      <form className="thread-foot" onSubmit={send}>
        <label className="btn btn-ghost btn-icon" style={{ cursor: 'pointer' }} title="Attach photo or video">
          <ImagePlus size={20} aria-hidden="true" /><span className="sr-only">Attach photo or video</span>
          <input type="file" hidden accept="image/*,video/mp4,video/webm,video/quicktime" onChange={(e) => { setFile(e.target.files?.[0] || null); e.target.value = '' }} />
        </label>
        <textarea className="textarea" rows={1} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={key} placeholder="Write a message" maxLength={4000} aria-label="Message" />
        <button className="btn btn-blue btn-icon" style={{ borderRadius: 999, width: 44, minHeight: 44 }} disabled={busy || (!text.trim() && !file)} aria-label="Send"><Send size={18} /></button>
      </form>
      {adding && (
        <Modal title="Add people" onClose={() => setAdding(false)}>
          <PeoplePicker multi cta="Add to group" exclude={c.members.map((m) => m.id)} onDone={async (ids) => {
            const { error } = await supabase.rpc('add_group_members', { cid: c.id, member_ids: ids })
            if (error) throw error
            setAdding(false); reload(); toast('Added.')
          }} />
        </Modal>
      )}
    </section>
  )
}

export default function Messages() {
  const { id } = useParams()
  const nav = useNavigate()
  const { profile } = useAuth()
  const { convs, loaded, reload } = useInbox()
  const [modal, setModal] = useState<null | 'dm' | 'group'>(null)
  const [q, setQ] = useState('')
  const active = convs.find((c) => c.id === id)
  const exclude = useMemo(() => (profile ? [profile.id] : []), [profile])

  // A chat opened from elsewhere may not be in the list yet.
  useEffect(() => { if (id && loaded && !active) reload() }, [id, loaded, active, reload])

  const list = convs.filter((c) => !q || titleOf(c, profile?.id).toLowerCase().includes(q.toLowerCase()))

  return (
    <div className="page wide" style={{ maxWidth: 1200 }}>
      <div className={'chat' + (id ? ' open' : '')}>
        <div className="chat-list">
          <div className="head">
            <h1 style={{ fontSize: 24, flex: 1 }}>Messages</h1>
            <button className="btn btn-ghost btn-icon" onClick={() => setModal('group')} aria-label="New group chat" title="New group chat"><Users size={19} /></button>
            <button className="btn btn-blue btn-icon" onClick={() => setModal('dm')} aria-label="New message" title="New message"><MessageSquarePlus size={19} /></button>
          </div>
          <div style={{ padding: '10px 12px' }}><input className="input" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search chats" aria-label="Search chats" style={{ padding: '9px 14px', borderRadius: 999 }} /></div>
          <div className="items">
            {!loaded && <div className="center" style={{ minHeight: 120 }}><div className="spin" /></div>}
            {loaded && !convs.length && <div className="empty"><h3>No chats yet</h3><p>Start a private conversation or a group.</p><button className="btn btn-blue btn-sm" onClick={() => setModal('dm')}>New message</button></div>}
            {list.map((c) => (
              <button key={c.id} className={'citem' + (c.id === id ? ' on' : '') + (c.unread ? ' unread' : '')} onClick={() => nav(`/app/messages/${c.id}`)}>
                <ConvIcon c={c} me={profile?.id} />
                <span className="t">
                  <b>{titleOf(c, profile?.id)}</b>
                  <small>{c.last_body ? (c.last_sender === profile?.id ? 'You: ' : '') + c.last_body : c.last_sender ? 'Sent an attachment' : 'No messages yet'}</small>
                </span>
                <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
                  <small className="muted" style={{ fontSize: 12 }}>{timeAgo(c.last_message_at)}</small>
                  {c.unread > 0 && <span className="badge" style={{ marginLeft: 0 }}>{c.unread}</span>}
                </span>
              </button>
            ))}
          </div>
        </div>
        {active ? <Thread key={active.id} c={active} onBack={() => nav('/app/messages')} /> : (
          <div className="thread"><div className="empty" style={{ margin: 'auto' }}>
            {id && !loaded ? <div className="spin" /> : <><Lock size={28} color="var(--blue-2)" /><h3 style={{ marginTop: 12 }}>Your private inbox</h3><p>Messages and group chats can only be read by the people in them.</p></>}
          </div></div>
        )}
      </div>
      {modal && (
        <Modal title={modal === 'dm' ? 'New message' : 'New group chat'} onClose={() => setModal(null)}>
          <PeoplePicker multi={modal === 'group'} cta={modal === 'dm' ? 'Start chat' : 'Create group'} exclude={exclude} onDone={async (ids, name) => {
            const { data, error } = modal === 'dm'
              ? await supabase.rpc('get_or_create_dm', { other: ids[0] })
              : await supabase.rpc('create_group', { group_name: name, member_ids: ids })
            if (error) throw error
            setModal(null); reload(); nav(`/app/messages/${data}`)
          }} />
        </Modal>
      )}
    </div>
  )
}
