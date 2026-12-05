import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Linkedin } from '../components/LinkedinIcon'
import { Logo } from '../components/Logo'
import { supabase } from '../lib/supabase'
import { errMsg, useTitle } from '../lib/util'
import { LEGAL } from '../lib/legal'
import { FEATURES } from '../lib/features'
import { storedRef } from '../lib/invite'

const appUrl = (path: string) => window.location.origin + import.meta.env.BASE_URL.replace(/\/$/, '') + path

export default function AuthPage({ mode }: { mode: 'login' | 'signup' | 'reset' }) {
  const nav = useNavigate()
  const loc = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [agreed, setAgreed] = useState(false)
  const mustAgree = mode === 'signup' && !agreed
  const from = (loc.state as { from?: string } | null)?.from || '/app'

  async function submit(e: FormEvent) {
    e.preventDefault(); setErr(null); setInfo(null)
    if (mustAgree) { setErr(`Please confirm you're ${LEGAL.minAge} or older and agree to the terms.`); return }
    setBusy(true)
    try {
      if (mode === 'signup') {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: name, ref: storedRef() || undefined, terms_accepted_at: new Date().toISOString(), terms_version: LEGAL.effective }, emailRedirectTo: appUrl('/onboarding') } })
        if (error) throw error
        if (data.session) nav('/onboarding')
        else setInfo('Check your inbox: we sent you a link to confirm your email. Then come back and log in.')
      } else if (mode === 'login') {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
        nav(from, { replace: true })
      } else {
        const { error } = await supabase.auth.updateUser({ password })
        if (error) throw error
        nav('/app', { replace: true })
      }
    } catch (e) { setErr(errMsg(e)) }
    setBusy(false)
  }

  async function forgot() {
    setErr(null); setInfo(null)
    if (!email) { setErr('Enter your email first, then press "Forgot password".'); return }
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: appUrl('/reset') })
    if (error) setErr(errMsg(error)); else setInfo('If that email has an account, a reset link is on its way.')
  }

  async function linkedin() {
    setErr(null)
    if (mustAgree) { setErr(`Please confirm you're ${LEGAL.minAge} or older and agree to the terms.`); return }
    const { error } = await supabase.auth.signInWithOAuth({ provider: 'linkedin_oidc', options: { redirectTo: appUrl('/app') } })
    if (error) setErr(errMsg(error))
  }

  const title = mode === 'signup' ? 'Apply to join Forgd' : mode === 'login' ? 'Welcome back' : 'Set a new password'
  useTitle(`${mode === 'signup' ? 'Apply to join' : mode === 'login' ? 'Log in' : 'New password'} · Forgd Society`)
  return (
    <div className="auth">
      <aside className="auth-side">
        <Link to="/"><Logo /></Link>
        <div>
          <h2>The private network for people who build.</h2>
          <p className="muted" style={{ maxWidth: 420, marginTop: 14 }}>Founders, AI builders and dreamers sharing the work: messages, groups, reels and projects.</p>
        </div>
        <span className="muted" style={{ fontSize: 14 }}>Invite-only · Every member reviewed</span>
      </aside>
      <main className="auth-main">
        <div className="auth-box">
          <div className="hide-desktop" style={{ marginBottom: 28 }}><Link to="/"><Logo /></Link></div>
          <h1>{title}</h1>
          <p className="muted" style={{ margin: '0 0 24px' }}>
            {mode === 'signup' ? 'Create your account, then tell us what you are building.' : mode === 'login' ? 'Log in to your Forgd account.' : 'Choose a new password for your account.'}
          </p>
          {mode === 'signup' && (
            <label className="agree">
              <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} required />
              <span>I'm {LEGAL.minAge} or older and I agree to the <Link to="/terms" target="_blank" className="text-link">Terms</Link>, <Link to="/privacy" target="_blank" className="text-link">Privacy Policy</Link> and <Link to="/guidelines" target="_blank" className="text-link">Community Guidelines</Link>.</span>
            </label>
          )}
          {mode === 'signup' && storedRef() && <div className="notice" style={{ marginBottom: 16 }}>You were invited by <b>@{storedRef()}</b>. They'll hear when you're in.</div>}
          {mode !== 'reset' && FEATURES.linkedinLogin && (
            <>
              <button className="btn btn-line" style={{ width: '100%' }} onClick={linkedin} type="button"><Linkedin size={18} /> Continue with LinkedIn</button>
              <div className="divider">or with email</div>
            </>
          )}
          <form className="stack" onSubmit={submit}>
            {mode === 'signup' && (
              <label className="field"><span>Full name</span><input className="input" value={name} onChange={(e) => setName(e.target.value)} required maxLength={80} autoComplete="name" /></label>
            )}
            {mode !== 'reset' && (
              <label className="field"><span>Email</span><input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" /></label>
            )}
            <label className="field"><span>{mode === 'reset' ? 'New password' : 'Password'}</span>
              <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={8} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
              {mode !== 'login' && <small>At least 8 characters.</small>}
            </label>
            {err && <div className="err" role="alert">{err}</div>}
            {info && <div className="notice">{info}</div>}
            <button className="btn btn-blue" disabled={busy} style={{ minHeight: 50 }}>{busy ? 'Please wait…' : mode === 'signup' ? 'Create account' : mode === 'login' ? 'Log in' : 'Save password'}</button>
          </form>
          <p className="muted" style={{ fontSize: 15, marginTop: 22 }}>
            {mode === 'signup' && <>Already a member? <Link to="/login" className="text-link">Log in</Link></>}
            {mode === 'login' && <>By logging in you agree to our <Link to="/terms" className="text-link">Terms</Link> and <Link to="/privacy" className="text-link">Privacy Policy</Link>.<br /></>}
            {mode === 'login' && <>New here? <Link to="/signup" className="text-link">Apply to join</Link> · <button type="button" onClick={forgot} className="text-link">Forgot password</button></>}
          </p>
        </div>
      </main>
    </div>
  )
}
