import { useEffect } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { Clock } from 'lucide-react'
import { Logo } from '../components/Logo'
import { useAuth } from '../lib/auth'
import { ProfileProblem } from '../App'

export default function Pending() {
  const { profile, refresh, signOut } = useAuth()
  useEffect(() => { const t = window.setInterval(refresh, 30000); return () => window.clearInterval(t) }, [refresh])
  if (!profile) return <ProfileProblem />
  if (!profile.onboarded) return <Navigate to="/onboarding" replace />
  if (profile.status === 'member') return <Navigate to="/app" replace />
  const rejected = profile.status === 'rejected'
  return (
    <div className="onb">
      <div className="row"><Link to="/"><Logo /></Link><span className="spacer" /><button className="btn btn-ghost btn-sm" onClick={signOut}>Log out</button></div>
      <div className="card stack" style={{ marginTop: 48, padding: 32 }}>
        <span className="ico" style={{ width: 52, height: 52, borderRadius: 14, display: 'grid', placeItems: 'center', background: 'var(--tan-bg)', color: 'var(--tan)' }}><Clock /></span>
        <h1 style={{ fontSize: 36 }}>{rejected ? 'Not this time.' : 'Your application is in.'}</h1>
        <p className="muted" style={{ fontSize: 18, margin: 0 }}>
          {rejected
            ? "Your application wasn't approved for this cohort. Keep building. You're welcome to update your profile and reach out again later."
            : `Thanks, ${profile.full_name?.split(' ')[0] || 'builder'}. A person reviews every application. This page opens Forgd for you automatically once you're approved.`}
        </p>
        <div className="row wrap"><button className="btn btn-blue" onClick={refresh}>Check status</button><Link className="btn btn-ghost" to="/">Back to home</Link></div>
      </div>
    </div>
  )
}
