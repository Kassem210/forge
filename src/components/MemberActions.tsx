import { useNavigate } from 'react-router-dom'
import { Check, MessageCircle, UserPlus } from 'lucide-react'
import { Linkedin } from './LinkedinIcon'
import type { Profile } from '../lib/types'
import type { Conn } from '../lib/connections'
import { safeUrl } from '../lib/util'
import { supabase } from '../lib/supabase'
import { useToast } from '../lib/toast'

export function MemberActions({ p, conn, onConnect, onAccept, onRemove, size }: {
  p: Profile; conn?: Conn; onConnect: () => void; onAccept: () => void; onRemove: () => void; size?: 'sm'
}) {
  const nav = useNavigate()
  const toast = useToast()
  const li = safeUrl(p.linkedin_url)
  const sm = size === 'sm' ? ' btn-sm' : ''
  async function message() {
    const { data, error } = await supabase.rpc('get_or_create_dm', { other: p.id })
    if (error) toast(error.message); else nav(`/app/messages/${data}`)
  }
  return (
    <div className="row wrap" style={{ gap: 8 }}>
      <button className={'btn btn-blue' + sm} onClick={message}><MessageCircle size={16} />Message</button>
      {!conn && <button className={'btn btn-line' + sm} onClick={onConnect}><UserPlus size={16} />Connect</button>}
      {conn?.status === 'pending' && conn.outgoing && <button className={'btn btn-line' + sm} onClick={onRemove} title="Cancel request">Requested</button>}
      {conn?.status === 'pending' && !conn.outgoing && <button className={'btn btn-tan' + sm} onClick={onAccept}><Check size={16} />Accept</button>}
      {conn?.status === 'accepted' && <span className="tag tag-blue" style={{ padding: '8px 12px' }}><Check size={14} style={{ marginRight: 4 }} />Connected</span>}
      {li && <a className={'btn btn-line' + sm} href={li} target="_blank" rel="noopener noreferrer" aria-label="Connect on LinkedIn" title="Connect on LinkedIn"><Linkedin size={16} />{size === 'sm' ? '' : 'LinkedIn'}</a>}
    </div>
  )
}
