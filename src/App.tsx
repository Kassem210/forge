import { Navigate, Route, Routes, useLocation } from 'react-router-dom'
import type { ReactNode } from 'react'
import { lazy, Suspense, useEffect } from 'react'
import { useAuth } from './lib/auth'
import { configured } from './lib/supabase'
import Landing from './pages/Landing'
import AuthPage from './pages/Auth'
import Onboarding from './pages/Onboarding'
import Pending from './pages/Pending'
import NotConfigured from './pages/NotConfigured'
import AppShell from './components/AppShell'
import Feed from './pages/Feed'
import Reels from './pages/Reels'
import Projects from './pages/Projects'
import Members from './pages/Members'
import ProfilePage from './pages/Profile'
import Messages from './pages/Messages'
import Settings from './pages/Settings'
import Admin from './pages/Admin'

// The globe ships with detailed map data, so it loads only when opened.
const Live = lazy(() => import('./pages/Live'))
const Legal = lazy(() => import('./pages/Legal'))
const Search = lazy(() => import('./pages/Search'))
const Notifications = lazy(() => import('./pages/Notifications'))
const PostPage = lazy(() => import('./pages/PostPage'))

function Loading() { return <div className="center"><div className="spin" aria-label="Loading" /></div> }

export function ProfileProblem() {
  const { error, refresh, signOut } = useAuth()
  return (
    <div className="center" style={{ padding: 24 }}>
      <div className="card" style={{ maxWidth: 520 }}>
        <h2 style={{ marginTop: 0 }}>We couldn't load your profile</h2>
        <p className="muted">{error}</p>
        {error && /permission denied/i.test(error) && <p className="muted">The site owner needs to run the API access grants at the end of <code>supabase/schema.sql</code> in the Supabase SQL Editor.</p>}
        <div className="row" style={{ gap: 10, marginTop: 16 }}>
          <button className="btn btn-blue" onClick={() => refresh()}>Try again</button>
          <button className="btn btn-ghost" onClick={signOut}>Log out</button>
        </div>
      </div>
    </div>
  )
}

function RequireSession({ children }: { children: ReactNode }) {
  const { session, loading } = useAuth()
  const loc = useLocation()
  if (!configured) return <NotConfigured />
  if (loading) return <Loading />
  if (!session) return <Navigate to="/login" state={{ from: loc.pathname }} replace />
  return <>{children}</>
}

function RequireMember({ children }: { children: ReactNode }) {
  const { profile, loading } = useAuth()
  if (loading) return <Loading />
  if (!profile) return <ProfileProblem />
  if (!profile.onboarded) return <Navigate to="/onboarding" replace />
  if (profile.status !== 'member') return <Navigate to="/pending" replace />
  return <>{children}</>
}

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => { if (!location.hash) window.scrollTo(0, 0) }, [pathname])
  return null
}

export default function App() {
  return (
    <>
      <ScrollTop />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/terms" element={<Suspense fallback={<Loading />}><Legal doc="terms" /></Suspense>} />
        <Route path="/privacy" element={<Suspense fallback={<Loading />}><Legal doc="privacy" /></Suspense>} />
        <Route path="/guidelines" element={<Suspense fallback={<Loading />}><Legal doc="guidelines" /></Suspense>} />
        <Route path="/login" element={configured ? <AuthPage mode="login" /> : <NotConfigured />} />
        <Route path="/signup" element={configured ? <AuthPage mode="signup" /> : <NotConfigured />} />
        <Route path="/reset" element={configured ? <AuthPage mode="reset" /> : <NotConfigured />} />
        <Route path="/onboarding" element={<RequireSession><Onboarding /></RequireSession>} />
        <Route path="/pending" element={<RequireSession><Pending /></RequireSession>} />
        <Route path="/app" element={<RequireSession><RequireMember><AppShell /></RequireMember></RequireSession>}>
          <Route index element={<Navigate to="feed" replace />} />
          <Route path="feed" element={<Feed />} />
          <Route path="live" element={<Suspense fallback={<Loading />}><Live /></Suspense>} />
          <Route path="reels" element={<Reels />} />
          <Route path="projects" element={<Projects />} />
          <Route path="members" element={<Members />} />
          <Route path="u/:username" element={<ProfilePage />} />
          <Route path="messages" element={<Messages />} />
          <Route path="messages/:id" element={<Messages />} />
          <Route path="settings" element={<Settings />} />
          <Route path="search" element={<Suspense fallback={<Loading />}><Search /></Suspense>} />
          <Route path="notifications" element={<Suspense fallback={<Loading />}><Notifications /></Suspense>} />
          <Route path="p/:id" element={<Suspense fallback={<Loading />}><PostPage /></Suspense>} />
          <Route path="admin" element={<Admin />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  )
}
