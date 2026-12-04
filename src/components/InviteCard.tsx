import { useEffect, useState } from 'react'
import { Check, Copy, Share2, UserPlus } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { inviteUrl } from '../lib/invite'
import { supabase } from '../lib/supabase'
import { useToast } from '../lib/toast'

export const INVITED_KEY = 'forgd_invite_shared'

/** Personal invite link with copy/share and how many people joined from it. */
export function InviteCard({ compact = false }: { compact?: boolean }) {
  const { profile } = useAuth()
  const toast = useToast()
  const [stats, setStats] = useState<{ joined: number; waiting: number } | null>(null)
  const [copied, setCopied] = useState(false)
  useEffect(() => { supabase.rpc('my_invites').then(({ data }) => { if (data) setStats(data as { joined: number; waiting: number }) }) }, [])
  if (!profile?.username) return null
  const url = inviteUrl(profile.username)
  const text = `I'm on Forgd Society, a private network for founders and AI builders. Apply with my invite:`
  const mark = () => { try { localStorage.setItem(INVITED_KEY, '1') } catch { /* ignore */ } }

  async function copy() {
    try { await navigator.clipboard.writeText(url); setCopied(true); mark(); setTimeout(() => setCopied(false), 1800) }
    catch { toast('Copy failed. Press and hold the link to copy it.') }
  }
  async function share() {
    try { await navigator.share({ title: 'Forgd Society', text, url }); mark() } catch { /* cancelled */ }
  }
  const canShare = typeof navigator !== 'undefined' && 'share' in navigator

  return (
    <div className={'card stack invite-card' + (compact ? ' compact' : '')}>
      <div className="row" style={{ gap: 10 }}>
        <UserPlus size={20} aria-hidden="true" style={{ color: 'var(--tan)' }} />
        <h2 style={{ fontSize: compact ? 18 : 20, flex: 1 }}>Invite your people</h2>
      </div>
      <p className="muted" style={{ margin: 0 }}>Know a founder or builder who belongs here? Send them your link. You'll get a notification when they're approved{stats ? '' : '.'}{stats && (stats.joined || stats.waiting) ? <> · <b style={{ color: 'var(--ink)' }}>{stats.joined} joined</b>{stats.waiting ? `, ${stats.waiting} waiting` : ''}.</> : stats ? '.' : null}</p>
      <div className="invite-row">
        <input className="input" readOnly value={url} onFocus={(e) => e.target.select()} aria-label="Your invite link" />
        <button className="btn btn-tan" onClick={copy}>{copied ? <><Check size={17} />Copied</> : <><Copy size={17} />Copy</>}</button>
        {canShare && <button className="btn btn-line btn-icon" onClick={share} aria-label="Share invite link" title="Share"><Share2 size={17} /></button>}
      </div>
    </div>
  )
}
