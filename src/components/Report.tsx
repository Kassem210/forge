import { useState, type FormEvent, type ReactNode } from 'react'
import { Flag } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Modal } from './Modal'
import { supabase } from '../lib/supabase'
import { useToast } from '../lib/toast'

export type ReportTarget = 'post' | 'comment' | 'member'

export const REASONS: { id: string; label: string; hint: string }[] = [
  { id: 'spam', label: 'Spam', hint: 'Mass DMs, copy-paste pitches, unwanted selling' },
  { id: 'scam', label: 'Scam or misleading', hint: 'Get-rich-quick, fake traction, “guaranteed returns”' },
  { id: 'harassment', label: 'Harassment or hate', hint: 'Bullying, threats, attacks on who someone is' },
  { id: 'inappropriate', label: 'Inappropriate content', hint: 'Sexual, graphic, illegal, or stolen work' },
  { id: 'fake', label: 'Fake account or impersonation', hint: 'Not a real person, or pretending to be someone else' },
  { id: 'other', label: 'Something else', hint: 'Tell us below' },
]
export const reasonLabel = (id: string) => REASONS.find((r) => r.id === id)?.label || id

const NOUN: Record<ReportTarget, string> = { post: 'post', comment: 'comment', member: 'member' }

/** Flag button + dialog. Pass `children` to render a custom trigger label. */
export function ReportButton({ type, id, className = 'act', iconSize = 17, children }: { type: ReportTarget; id: string; className?: string; iconSize?: number; children?: ReactNode }) {
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [details, setDetails] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!reason) return
    setBusy(true)
    // reporter_id is set again by the database from your session.
    const { data: s } = await supabase.auth.getUser()
    const { error } = await supabase.from('reports').insert({ reporter_id: s.user?.id, target_type: type, target_id: id, reason, details: details.trim() || null })
    setBusy(false)
    if (error) {
      toast(error.code === '23505' ? "You've already reported this. An admin will review it." : error.message)
      if (error.code === '23505') setOpen(false)
      return
    }
    setOpen(false); setReason(''); setDetails('')
    toast('Thanks. An admin will review your report.')
  }

  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)} aria-label={children ? undefined : `Report ${NOUN[type]}`} title={`Report ${NOUN[type]}`}>
        <Flag size={iconSize} />{children}
      </button>
      {open && (
        <Modal title={`Report this ${NOUN[type]}`} onClose={() => !busy && setOpen(false)}>
          <form className="stack" onSubmit={submit}>
            <p className="muted" style={{ margin: 0 }}>Reports are private. The person won't know who reported them. See our <Link className="text-link" to="/guidelines" target="_blank">Community Guidelines</Link>.</p>
            <fieldset className="report-reasons">
              <legend className="sr-only">Reason</legend>
              {REASONS.map((r) => (
                <label key={r.id} className={'report-reason' + (reason === r.id ? ' on' : '')}>
                  <input type="radio" name="reason" value={r.id} checked={reason === r.id} onChange={() => setReason(r.id)} />
                  <span><b>{r.label}</b><small>{r.hint}</small></span>
                </label>
              ))}
            </fieldset>
            <label className="field"><span>Anything else we should know? <small className="muted">(optional)</small></span>
              <textarea className="textarea" rows={3} maxLength={1000} value={details} onChange={(e) => setDetails(e.target.value)} placeholder={reason === 'other' ? 'What happened?' : ''} required={reason === 'other'} />
            </label>
            <div className="row" style={{ justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn btn-ghost" onClick={() => setOpen(false)} disabled={busy}>Cancel</button>
              <button className="btn btn-blue" disabled={!reason || busy}>{busy ? 'Sending…' : 'Send report'}</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  )
}
