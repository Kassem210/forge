import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Clapperboard, FileText, ImagePlus, Rocket, Video, X } from 'lucide-react'
import { Avatar } from './Avatar'
import { supabase } from '../lib/supabase'
import { STAGES, type Post, type PostKind, type Profile } from '../lib/types'
import { errMsg, normalizeUrl, uploadFile } from '../lib/util'
import { useAuth } from '../lib/auth'
import { useToast } from '../lib/toast'

const KINDS: { k: PostKind; label: string; icon: typeof FileText }[] = [
  { k: 'post', label: 'Post', icon: FileText },
  { k: 'reel', label: 'Reel', icon: Clapperboard },
  { k: 'video', label: 'Video', icon: Video },
  { k: 'project', label: 'Project', icon: Rocket },
]

export function Composer({ initialKind = 'post', onPosted }: { initialKind?: PostKind; onPosted: (p: Post, a: Profile) => void }) {
  const { profile } = useAuth()
  const toast = useToast()
  const [kind, setKind] = useState<PostKind>(initialKind)
  const [body, setBody] = useState('')
  const [title, setTitle] = useState('')
  const [stage, setStage] = useState<string>('Building')
  const [link, setLink] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const input = useRef<HTMLInputElement>(null)

  useEffect(() => setKind(initialKind), [initialKind])
  useEffect(() => { if (!file) { setPreview(null); return } const u = URL.createObjectURL(file); setPreview(u); return () => URL.revokeObjectURL(u) }, [file])

  const needsVideo = kind === 'reel' || kind === 'video'
  function pick(f?: File) {
    if (!f) return
    if (needsVideo && !f.type.startsWith('video/')) { setErr('Reels and videos need a video file.'); return }
    setErr(null); setFile(f)
  }

  async function submit(e: FormEvent) {
    e.preventDefault(); if (!profile) return
    setErr(null)
    if (needsVideo && !file) { setErr('Add a video to post a ' + kind + '.'); return }
    if (kind === 'project' && !title.trim()) { setErr('Give your project a name.'); return }
    if (!body.trim() && !file && kind !== 'project') { setErr('Write something or add media.'); return }
    setBusy(true)
    try {
      let media_url: string | null = null, media_type: 'image' | 'video' | null = null
      if (file) { const u = await uploadFile('media', profile.id, file); media_url = u.url; media_type = u.type }
      const row = {
        author_id: profile.id, kind, body: body.trim() || null, media_url, media_type,
        title: kind === 'project' ? title.trim() : null, stage: kind === 'project' ? stage : null,
        link: normalizeUrl(link),
      }
      const { data, error } = await supabase.from('posts').insert(row).select().single()
      if (error) throw error
      onPosted({ ...(data as Post), like_count: 0, comment_count: 0, liked: false }, profile)
      setBody(''); setTitle(''); setLink(''); setFile(null)
      toast(kind === 'reel' ? 'Your reel is live.' : 'Posted.')
    } catch (e) { setErr(errMsg(e)) }
    setBusy(false)
  }

  return (
    <form className="card composer" onSubmit={submit}>
      <div className="tabs" role="tablist" aria-label="Post type">
        {KINDS.map(({ k, label, icon: I }) => (
          <button key={k} type="button" role="tab" aria-selected={kind === k} className={kind === k ? 'on' : ''} onClick={() => { setKind(k); setFile(null) }}><I size={15} />{label}</button>
        ))}
      </div>
      <div className="row" style={{ alignItems: 'flex-start', marginTop: 14 }}>
        <Avatar p={profile} size={40} />
        <div style={{ flex: 1 }} className="stack">
          {kind === 'project' && (
            <div className="grid2" style={{ gap: 10 }}>
              <input className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Project name" maxLength={120} />
              <select className="select" value={stage} onChange={(e) => setStage(e.target.value)} aria-label="Stage">{STAGES.map((s) => <option key={s}>{s}</option>)}</select>
            </div>
          )}
          <textarea className="textarea" value={body} onChange={(e) => setBody(e.target.value)} maxLength={5000}
            placeholder={kind === 'project' ? 'What is it, who is it for, and what do you need? (feedback, users, a co-founder…)' : kind === 'post' ? 'Share a win, a lesson, or what you’re stuck on…' : 'Write a caption'} />
          {(kind === 'project' || kind === 'post') && (
            <input className="input" value={link} onChange={(e) => setLink(e.target.value)} placeholder="Link (optional), e.g. yourproduct.com" />
          )}
        </div>
      </div>
      {preview && (
        <div className="preview">
          {file?.type.startsWith('video/') ? <video src={preview} controls playsInline /> : <img src={preview} alt="Selected media" />}
          <button type="button" className="btn btn-icon" onClick={() => setFile(null)} aria-label="Remove media"><X size={18} /></button>
        </div>
      )}
      {err && <div className="err" role="alert" style={{ marginTop: 10 }}>{err}</div>}
      <div className="composer-foot">
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => input.current?.click()}>
          {needsVideo ? <Video size={17} /> : <ImagePlus size={17} />}{needsVideo ? 'Choose video' : 'Photo or video'}
        </button>
        <input ref={input} type="file" hidden accept={needsVideo ? 'video/mp4,video/webm,video/quicktime' : 'image/*,video/mp4,video/webm,video/quicktime'} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
        <small className="muted">{needsVideo ? 'Up to 50 MB' : ''}</small>
        <span className="spacer" />
        <button className="btn btn-blue" disabled={busy}>{busy ? (file ? 'Uploading…' : 'Posting…') : 'Post'}</button>
      </div>
    </form>
  )
}
