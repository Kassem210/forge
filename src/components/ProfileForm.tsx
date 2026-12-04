import { useState, type FormEvent } from 'react'
import { Camera, ImagePlus, X } from 'lucide-react'
import { Avatar } from './Avatar'
import { supabase } from '../lib/supabase'
import type { Profile } from '../lib/types'
import { errMsg, normalizeUrl, primeProfile, uploadFile } from '../lib/util'

export function ProfileForm({ profile, onboarding, onSaved }: { profile: Profile; onboarding?: boolean; onSaved: (p: Profile) => void }) {
  const [f, setF] = useState({
    full_name: profile.full_name || '',
    username: profile.username || '',
    headline: profile.headline || '',
    building: profile.building || '',
    dream: profile.dream || '',
    bio: profile.bio || '',
    location: profile.location || '',
    linkedin_url: profile.linkedin_url || '',
    website: profile.website || '',
    tags: (profile.tags || []).join(', '),
    application: profile.application || '',
  })
  const [avatar, setAvatar] = useState(profile.avatar_url)
  const [cover, setCover] = useState(profile.cover_url)
  const [coverBusy, setCoverBusy] = useState(false)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const set = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value })

  async function pickAvatar(file?: File) {
    if (!file) return
    setErr(null)
    try { setAvatar((await uploadFile('avatars', profile.id, file)).url) } catch (e) { setErr(errMsg(e)) }
  }

  async function pickCover(file?: File) {
    if (!file) return
    if (!file.type.startsWith('image/')) { setErr('Cover must be an image.'); return }
    setErr(null); setCoverBusy(true)
    try { setCover((await uploadFile('media', profile.id, file)).url) } catch (e) { setErr(errMsg(e)) }
    setCoverBusy(false)
  }

  async function submit(e: FormEvent) {
    e.preventDefault(); setErr(null)
    const username = f.username.trim().toLowerCase()
    if (!/^[a-z0-9_]{3,24}$/.test(username)) { setErr('Username: 3–24 characters, lowercase letters, numbers or underscores.'); return }
    const linkedin = normalizeUrl(f.linkedin_url)
    if (linkedin && !/linkedin\.com\//i.test(linkedin)) { setErr('That LinkedIn link doesn’t look right. Paste your profile URL, e.g. linkedin.com/in/you'); return }
    setBusy(true)
    const patch = {
      full_name: f.full_name.trim(), username, headline: f.headline.trim(), building: f.building.trim(), dream: f.dream.trim(),
      bio: f.bio.trim(), location: f.location.trim(), linkedin_url: linkedin, website: normalizeUrl(f.website),
      tags: f.tags.split(',').map((t) => t.trim()).filter(Boolean).slice(0, 10).map((t) => t.slice(0, 30)),
      application: f.application.trim() || null, avatar_url: avatar, cover_url: cover, onboarded: true,
    }
    const { data, error } = await supabase.from('profiles').update(patch).eq('id', profile.id).select().single()
    setBusy(false)
    if (error) { setErr(error.code === '23505' ? 'That username is taken. Try another.' : errMsg(error)); return }
    primeProfile(data as Profile)
    onSaved(data as Profile)
  }

  return (
    <form className="stack" onSubmit={submit}>
      <div className="field">
        <span>Cover image <small className="muted">(optional)</small></span>
        <div className="cover cover-edit" style={cover ? { backgroundImage: `url("${cover}")` } : undefined}>
          {coverBusy && <div className="spin" />}
          <div className="cover-actions">
            <label className="btn btn-line btn-sm glass" style={{ cursor: 'pointer' }}>
              <ImagePlus size={16} /> {cover ? 'Change cover' : 'Add a cover'}
              <input type="file" accept="image/*" hidden onChange={(e) => { pickCover(e.target.files?.[0]); e.target.value = '' }} />
            </label>
            {cover && <button type="button" className="btn btn-line btn-sm glass" onClick={() => setCover(null)}><X size={16} /> Remove</button>}
          </div>
        </div>
        <small>Wide images work best, around 1500 × 500.</small>
      </div>
      <div className="row" style={{ gap: 16 }}>
        <Avatar p={{ ...profile, full_name: f.full_name, avatar_url: avatar }} size={76} />
        <label className="btn btn-line btn-sm" style={{ cursor: 'pointer' }}>
          <Camera size={16} /> {avatar ? 'Change photo' : 'Add a photo'}
          <input type="file" accept="image/*" hidden onChange={(e) => pickAvatar(e.target.files?.[0])} />
        </label>
      </div>
      <div className="grid2">
        <label className="field"><span>Full name</span><input className="input" value={f.full_name} onChange={set('full_name')} required maxLength={80} /></label>
        <label className="field"><span>Username</span><input className="input" value={f.username} onChange={set('username')} required maxLength={24} placeholder="yourname" autoCapitalize="none" /></label>
      </div>
      <label className="field"><span>Headline</span><input className="input" value={f.headline} onChange={set('headline')} required maxLength={120} placeholder="Founder @ Acme · AI agents for clinics" /></label>
      <label className="field"><span>What are you building?</span><input className="input" value={f.building} onChange={set('building')} required maxLength={200} placeholder="An AI copilot that books and preps every patient visit" /></label>
      <label className="field"><span>The dream</span><textarea className="textarea" value={f.dream} onChange={set('dream')} maxLength={500} placeholder="Where is this all going? What would you sacrifice to get there?" /></label>
      <label className="field"><span>Niche and skills</span><input className="input" value={f.tags} onChange={set('tags')} maxLength={300} placeholder="AI, SaaS, growth, design, fintech" /><small>Separate with commas. These become your circles.</small></label>
      <div className="grid2">
        <label className="field"><span>LinkedIn profile</span><input className="input" value={f.linkedin_url} onChange={set('linkedin_url')} placeholder="linkedin.com/in/you" /></label>
        <label className="field"><span>Website</span><input className="input" value={f.website} onChange={set('website')} placeholder="yourproduct.com" /></label>
      </div>
      <div className="grid2">
        <label className="field"><span>Location</span><input className="input" value={f.location} onChange={set('location')} maxLength={80} placeholder="Cairo, Egypt" /><small>City, Country. This puts you on the Live globe.</small></label>
      </div>
      <label className="field"><span>About</span><textarea className="textarea" value={f.bio} onChange={set('bio')} maxLength={1000} placeholder="Your story so far." /></label>
      {(onboarding || profile.status === 'pending') && (
        <label className="field"><span>Why do you want to join Forge?</span><textarea className="textarea" value={f.application} onChange={set('application')} required maxLength={2000} placeholder="What have you built before, what are you working on now, and what will you bring to the community?" /><small>Read by a person who reviews every application.</small></label>
      )}
      {err && <div className="err" role="alert">{err}</div>}
      <button className="btn btn-blue" disabled={busy || coverBusy} style={{ alignSelf: 'flex-start', minHeight: 50, padding: '0 28px' }}>{busy ? 'Saving…' : onboarding ? 'Submit application' : 'Save profile'}</button>
    </form>
  )
}
