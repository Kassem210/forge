import { Link, Navigate, useNavigate } from 'react-router-dom'
import { Logo } from '../components/Logo'
import { ProfileForm } from '../components/ProfileForm'
import { useAuth } from '../lib/auth'
import { ProfileProblem } from '../App'

export default function Onboarding() {
  const { profile, refresh, signOut } = useAuth()
  const nav = useNavigate()
  if (!profile) return <ProfileProblem />
  if (profile.onboarded) return <Navigate to={profile.status === 'member' ? '/app' : '/pending'} replace />
  return (
    <div className="onb">
      <div className="row"><Link to="/"><Logo /></Link><span className="spacer" /><button className="btn btn-ghost btn-sm" onClick={signOut}>Log out</button></div>
      <div style={{ margin: '40px 0 28px' }}>
        <span className="pill"><span className="dot" />Step 2 of 2</span>
        <h1 style={{ fontSize: 'clamp(32px,5vw,48px)', marginTop: 16 }}>Tell us what you're building.</h1>
        <p className="muted" style={{ fontSize: 18, margin: '10px 0 0' }}>This becomes your profile, and your application to join.</p>
      </div>
      <div className="card"><ProfileForm profile={profile} onboarding onSaved={async (p) => { await refresh(); nav(p.status === 'member' ? '/app' : '/pending', { replace: true }) }} /></div>
    </div>
  )
}
