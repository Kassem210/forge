import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Avatar } from '../components/Avatar'
import { supabase } from '../lib/supabase'
import type { Profile } from '../lib/types'
import { displayName, safeUrl, timeAgo } from '../lib/util'
import { useAuth } from '../lib/auth'
import { useToast } from '../lib/toast'
import { OG_LIMIT, OgBadge } from '../components/OgBadge'

type Tab = 'pending' | 'member' | 'rejected'

export default function Admin() {
  const { profile } = useAuth()
  const toast = useToast()
  const [tab, setTab] = useState<Tab>('pending')
  const [rows, setRows] = useState<Profile[] | null>(null)
  const load = useCallback(async () => {
    setRows(null)
    let q = supabase.from('profiles').select('*').eq('status', tab).order('created_at', { ascending: false }).limit(500)
    if (tab === 'pending') q = q.eq('onboarded', true)
    const { data } = await q
    setRows((data || []) as Profile[])
  }, [tab])
  useEffect(() => { load() }, [load])
  // Highest member number handed out so far, to show how many OG spots are left.
  const [lastNumber, setLastNumber] = useState<number | null>(null)
  useEffect(() => {
    supabase.from('profiles').select('member_number').not('member_number', 'is', null).order('member_number', { ascending: false }).limit(1)
      .then(({ data }) => setLastNumber((data?.[0] as { member_number: number } | undefined)?.member_number ?? 0))
  }, [rows])
  const ogLeft = lastNumber === null ? null : Math.max(0, OG_LIMIT - lastNumber)

  async function set(p: Profile, patch: Partial<Profile>, msg: string) {
    const { error } = await supabase.from('profiles').update(patch).eq('id', p.id)
    if (error) { toast(error.message); return }
    toast(msg); setRows((r) => (r || []).filter((x) => x.id !== p.id || (patch.is_admin !== undefined && patch.status === undefined)).map((x) => (x.id === p.id ? { ...x, ...patch } : x)))
  }

  if (!profile?.is_admin) return <Navigate to="/app/feed" replace />
  return (
    <div className="page">
      <div className="page-head"><div><h1>Applications</h1><p>Approve the people who belong in Forge.</p></div></div>
      {ogLeft !== null && (
        <div className="card row og-spots" style={{ marginBottom: 16, gap: 12 }}>
          <OgBadge n={1} />
          <span style={{ flex: 1 }}>{ogLeft > 0
            ? <><b>{ogLeft} OG spot{ogLeft === 1 ? '' : 's'} left.</b> The next person you approve becomes member #{(lastNumber || 0) + 1} and gets the OG badge for good.</>
            : <>All {OG_LIMIT} OG spots are taken. New members get a member number but no OG badge.</>}</span>
        </div>
      )}
      <div className="tabs" style={{ marginBottom: 18 }}>
        {(['pending', 'member', 'rejected'] as Tab[]).map((t) => <button key={t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t === 'pending' ? 'Waiting' : t === 'member' ? 'Members' : 'Declined'}</button>)}
      </div>
      {rows === null ? <div className="center"><div className="spin" /></div> : !rows.length ? (
        <div className="card empty"><h3>{tab === 'pending' ? 'No one waiting' : 'Nobody here'}</h3><p>{tab === 'pending' ? 'New applications show up here.' : ''}</p></div>
      ) : (
        <div className="stack">
          {rows.map((p) => {
            const li = safeUrl(p.linkedin_url)
            return (
              <div className="card stack" key={p.id} style={{ gap: 12 }}>
                <div className="row">
                  <Avatar p={p} size={48} />
                  <div style={{ flex: 1 }}>
                    {tab === 'member' ? <Link to={`/app/u/${p.username}`}><b>{displayName(p)}</b></Link> : <b>{displayName(p)}</b>} <OgBadge n={p.member_number} />
                    <div className="muted" style={{ fontSize: 14 }}>@{p.username} · applied {timeAgo(p.created_at)}{p.location ? ' · ' + p.location : ''}</div>
                  </div>
                  {p.is_admin && <span className="tag tag-blue">Admin</span>}
                </div>
                {p.headline && <div>{p.headline}</div>}
                {p.building && <div><span className="mono">Building</span><div style={{ color: 'var(--ink-2)' }}>{p.building}</div></div>}
                {p.application && <div className="notice" style={{ whiteSpace: 'pre-wrap' }}>{p.application}</div>}
                <div className="row wrap">
                  {tab !== 'member' && <button className="btn btn-blue btn-sm" onClick={() => set(p, { status: 'member' }, 'Approved.')}>Approve</button>}
                  {tab === 'pending' && <button className="btn btn-ghost btn-sm" onClick={() => set(p, { status: 'rejected' }, 'Declined.')}>Decline</button>}
                  {tab === 'member' && p.id !== profile.id && <>
                    <button className="btn btn-line btn-sm" onClick={() => set(p, { is_admin: !p.is_admin }, p.is_admin ? 'Admin removed.' : 'Made admin.')}>{p.is_admin ? 'Remove admin' : 'Make admin'}</button>
                    <button className="btn btn-ghost btn-sm btn-danger" onClick={() => { if (window.confirm(`Remove ${displayName(p)} from Forge?`)) set(p, { status: 'rejected' }, 'Removed.') }}>Remove</button>
                  </>}
                  {li && <a className="btn btn-ghost btn-sm" href={li} target="_blank" rel="noopener noreferrer">LinkedIn</a>}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
