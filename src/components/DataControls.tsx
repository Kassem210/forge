import { useState } from 'react'
import { Download, Trash2 } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Modal } from './Modal'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { useToast } from '../lib/toast'
import { errMsg } from '../lib/util'
import { LEGAL } from '../lib/legal'

// List every file a member uploaded (files live under <bucket>/<user id>/...).
async function listOwnFiles(bucket: 'avatars' | 'media', uid: string) {
  const out: string[] = []
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await supabase.storage.from(bucket).list(uid, { limit: 1000, offset })
    if (error) throw error
    out.push(...(data || []).filter((f) => f.id).map((f) => `${uid}/${f.name}`))
    if (!data || data.length < 1000) break
  }
  return out
}

export function DataControls() {
  const { profile, session, signOut } = useAuth()
  const toast = useToast()
  const [busy, setBusy] = useState<'export' | 'delete' | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [typed, setTyped] = useState('')
  if (!profile) return null
  const uid = profile.id

  async function exportData() {
    setBusy('export')
    try {
      const q = async <T,>(p: PromiseLike<{ data: T | null; error: unknown }>) => { const { data, error } = await p; if (error) throw error; return data }
      const [posts, comments, likes, connections, memberships, messages, avatars, media] = await Promise.all([
        q(supabase.from('posts').select('*').eq('author_id', uid)),
        q(supabase.from('comments').select('*').eq('author_id', uid)),
        q(supabase.from('likes').select('*').eq('user_id', uid)),
        q(supabase.from('connections').select('*').or(`requester_id.eq.${uid},addressee_id.eq.${uid}`)),
        q(supabase.from('conversation_members').select('*').eq('user_id', uid)),
        q(supabase.from('messages').select('*').eq('sender_id', uid).order('created_at')),
        listOwnFiles('avatars', uid),
        listOwnFiles('media', uid),
      ])
      const fileUrl = (b: 'avatars' | 'media') => (p: string) => supabase.storage.from(b).getPublicUrl(p).data.publicUrl
      const dump = {
        exported_at: new Date().toISOString(),
        note: `Your personal data from ${LEGAL.brand}. Messages include those you sent; uploaded files are listed as links.`,
        account: { id: uid, email: session?.user.email, created_at: session?.user.created_at, terms_accepted_at: session?.user.user_metadata?.terms_accepted_at ?? null },
        profile, posts, comments, likes, connections, conversations: memberships, messages_sent: messages,
        uploaded_files: [...avatars.map(fileUrl('avatars')), ...media.map(fileUrl('media'))],
      }
      const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' })
      const a = document.createElement('a')
      a.href = URL.createObjectURL(blob)
      a.download = `${LEGAL.brand.toLowerCase()}-data-${profile!.username || uid}.json`
      a.click()
      setTimeout(() => URL.revokeObjectURL(a.href), 5000)
      toast('Your data is downloading.')
    } catch (e) { toast(errMsg(e)) }
    setBusy(null)
  }

  async function deleteAccount() {
    setBusy('delete')
    try {
      // Remove uploaded files first (the database can't reach file storage), then the account.
      for (const bucket of ['avatars', 'media'] as const) {
        const files = await listOwnFiles(bucket, uid)
        for (let i = 0; i < files.length; i += 100) {
          const { error } = await supabase.storage.from(bucket).remove(files.slice(i, i + 100))
          if (error) throw error
        }
      }
      const { error } = await supabase.rpc('delete_my_account')
      if (error) throw error
      await signOut().catch(() => {})
      window.location.replace(import.meta.env.BASE_URL)
    } catch (e) { toast(errMsg(e)); setBusy(null) }
  }

  return (
    <div className="card stack" style={{ marginTop: 20 }}>
      <h2 style={{ fontSize: 20 }}>Your data</h2>
      <p className="muted" style={{ margin: 0 }}>Download a copy of everything you've shared on {LEGAL.brand}, or delete your account. See our <Link className="text-link" to="/privacy">Privacy Policy</Link>.</p>
      <div className="row wrap">
        <button className="btn btn-line" onClick={exportData} disabled={busy !== null}><Download size={18} />{busy === 'export' ? 'Preparing…' : 'Download my data'}</button>
        <button className="btn btn-ghost btn-danger" onClick={() => { setTyped(''); setConfirming(true) }} disabled={busy !== null}><Trash2 size={18} />Delete my account</button>
      </div>
      {confirming && (
        <Modal title="Delete your account?" onClose={() => busy !== 'delete' && setConfirming(false)}>
          <div className="stack">
            <p style={{ margin: 0 }}>This permanently deletes your profile, posts, comments, likes, connections, the messages you sent and every file you uploaded. {profile.member_number ? <>You'll also lose member number #{profile.member_number}{profile.member_number <= 100 ? ' and your Founder’s Circle badge' : ''}. </> : null}<b>This can't be undone.</b></p>
            <label className="field"><span>Type <b>DELETE</b> to confirm</span><input className="input" value={typed} onChange={(e) => setTyped(e.target.value)} autoComplete="off" autoCapitalize="characters" /></label>
            <div className="row" style={{ justifyContent: 'flex-end', gap: 10 }}>
              <button className="btn btn-ghost" onClick={() => setConfirming(false)} disabled={busy === 'delete'}>Cancel</button>
              <button className="btn btn-danger-solid" onClick={deleteAccount} disabled={typed.trim() !== 'DELETE' || busy === 'delete'}>{busy === 'delete' ? 'Deleting…' : 'Delete forever'}</button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}
