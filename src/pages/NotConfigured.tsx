import { Link } from 'react-router-dom'
import { Logo } from '../components/Logo'

export default function NotConfigured() {
  return (
    <div className="onb">
      <Link to="/"><Logo /></Link>
      <div className="card stack" style={{ marginTop: 32 }}>
        <h1 style={{ fontSize: 30 }}>Almost ready</h1>
        <p className="muted" style={{ margin: 0 }}>Forgd isn't connected to its database yet. The site owner needs to add the Supabase URL and anon key (see README → Setup). Once that's done, sign-up and log-in will work here.</p>
        <Link className="btn btn-blue" to="/" style={{ alignSelf: 'flex-start' }}>Back to home</Link>
      </div>
    </div>
  )
}
