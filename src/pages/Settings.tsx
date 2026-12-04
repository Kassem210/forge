import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { LogOut } from 'lucide-react'
import { ProfileForm } from '../components/ProfileForm'
import { InstallCard } from '../components/InstallApp'
import { DataControls } from '../components/DataControls'
import { InviteCard } from '../components/InviteCard'
import { Link } from 'react-router-dom'
import { useAuth } from '../lib/auth'
import { supabase } from '../lib/supabase'
import { useToast } from '../lib/toast'
import { errMsg } from '../lib/util'

export default function Settings() {
  const { profile, refresh, signOut, session } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const [pw, setPw] = useState('')
  async function changePw(e: FormEvent) {
    e.preventDefault()
    const { error } = await supabase.auth.updateUser({ password: pw })
    if (error) toast(errMsg(error)); else { setPw(''); toast('Password updated.') }
  }
  if (!profile) return null
  return (
    <div className="page">
      <div className="page-head"><div><h1>Settings</h1><p>Your profile is what other members see.</p></div></div>
      <div className="card"><ProfileForm profile={profile} onSaved={async (p) => { await refresh(); toast('Profile saved.'); nav(`/app/u/${p.username}`) }} /></div>
      <div style={{ marginTop: 20 }}><InviteCard /></div>
      <InstallCard />
      <div className="card stack" style={{ marginTop: 20 }}>
        <h2 style={{ fontSize: 20 }}>Account</h2>
        <div className="muted">Signed in as {session?.user.email}</div>
        <form className="row wrap" onSubmit={changePw}>
          <input className="input" style={{ flex: 1, minWidth: 220 }} type="password" minLength={8} required value={pw} onChange={(e) => setPw(e.target.value)} placeholder="New password (8+ characters)" autoComplete="new-password" aria-label="New password" />
          <button className="btn btn-line">Change password</button>
        </form>
        <button className="btn btn-ghost btn-danger" style={{ alignSelf: 'flex-start' }} onClick={signOut}><LogOut size={18} />Log out</button>
      </div>
      <DataControls />
      <p className="muted legal-links"><Link to="/terms">Terms</Link> · <Link to="/privacy">Privacy</Link> · <Link to="/guidelines">Community Guidelines</Link></p>
    </div>
  )
}
