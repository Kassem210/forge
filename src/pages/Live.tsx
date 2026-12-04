import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Crosshair, Globe2, MapPin, Minus, Plus } from 'lucide-react'
import { Avatar } from '../components/Avatar'
import { useAuth } from '../lib/auth'
import { countryAt, countryCenters, createGlobe, type GlobePoint } from '../lib/globe'
import { jitter, locate, setCountryCenters, setCountryNames, type Place } from '../lib/places'
import { useOnline } from '../lib/presence'
import { supabase } from '../lib/supabase'
import type { Profile } from '../lib/types'
import { displayName } from '../lib/util'
import { OgBadge } from '../components/OgBadge'

type Member = Pick<Profile, 'id' | 'full_name' | 'username' | 'avatar_url' | 'headline' | 'location' | 'member_number'>
type Placed = Member & { place: Place | null }

// Country data is static, so set it up once for the location parser.
const { centers, names } = countryCenters()
setCountryCenters(centers)
setCountryNames(names)

const fmt = (n: number) => n.toLocaleString()

export default function Live() {
  const { profile } = useAuth()
  const online = useOnline()
  const nav = useNavigate()
  const canvas = useRef<HTMLCanvasElement>(null)
  const globe = useRef<ReturnType<typeof createGlobe> | null>(null)
  const [members, setMembers] = useState<Member[] | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [hover, setHover] = useState<{ id: string; x: number; y: number } | null>(null)

  useEffect(() => {
    supabase.from('profiles').select('id,full_name,username,avatar_url,headline,location,member_number').eq('status', 'member').limit(5000)
      .then(({ data, error }) => { if (error) setErr(error.message); else setMembers((data as Member[]) || []) })
  }, [])

  const placed: Placed[] = useMemo(() => (members || []).map((m) => {
    const place = locate(m.location)
    // A city on its own ("Singapore", "Seoul"): find its country from the map.
    if (place && !place.country) place.country = countryAt(place.lonlat)
    return { ...m, place }
  }), [members])
  const byId = useMemo(() => new Map(placed.map((m) => [m.id, m])), [placed])

  // Create the globe once; route clicks to profiles.
  useEffect(() => {
    if (!canvas.current) return
    const g = createGlobe(canvas.current, {
      onHover: setHover,
      onClick: (id) => { const m = byIdRef.current.get(id); if (m?.username) nav(`/app/u/${m.username}`) },
    })
    globe.current = g
    return () => g.destroy()
  }, [nav])
  const byIdRef = useRef(byId)
  byIdRef.current = byId

  // Feed members and live presence into the globe.
  useEffect(() => {
    const pts: GlobePoint[] = placed.filter((m) => m.place).map((m) => ({ id: m.id, lonlat: jitter(m.id, m.place!.lonlat), online: online.has(m.id) }))
    globe.current?.setPoints(pts)
  }, [placed, online])

  const onlineMembers = placed.filter((m) => online.has(m.id))
  const mapped = placed.filter((m) => m.place)
  const countries = new Map<string, { n: number; on: number }>()
  for (const m of mapped) {
    const c = m.place!.country || 'Other'
    const e = countries.get(c) || { n: 0, on: 0 }
    e.n++; if (online.has(m.id)) e.on++
    countries.set(c, e)
  }
  const topCountries = [...countries.entries()].sort((a, b) => b[1].n - a[1].n).slice(0, 8)
  const maxN = topCountries[0]?.[1].n || 1
  const me = profile ? byId.get(profile.id) : undefined
  const hovered = hover ? byId.get(hover.id) : undefined

  return (
    <div className="page wide live">
      <div className="page-head">
        <div>
          <h1>Live</h1>
          <p>Forgd members around the world. Glowing dots are online right now.</p>
        </div>
      </div>

      <section className="globe-stage" aria-label="Globe of Forgd members">
        <canvas ref={canvas} className="globe-canvas" role="img" aria-label={`Globe showing ${mapped.length} members, ${onlineMembers.length} online now`} />

        <div className="globe-stats">
          <div className="gstat on"><span className="live-dot" aria-hidden="true" /><b>{fmt(onlineMembers.length)}</b><span>online now</span></div>
          <div className="gstat"><b>{fmt(placed.length)}</b><span>members</span></div>
          <div className="gstat"><b>{fmt([...countries.keys()].filter((c) => c !== 'Other').length)}</b><span>countries</span></div>
        </div>

        <div className="globe-ctrls">
          {me?.place && <button className="btn btn-line btn-icon glass" onClick={() => globe.current?.focus(me.place!.lonlat)} aria-label="Turn to my location" title="Turn to my location"><Crosshair size={18} /></button>}
          <button className="btn btn-line btn-icon glass" onClick={() => globe.current?.zoomBy(1.25)} aria-label="Zoom in" title="Zoom in"><Plus size={18} /></button>
          <button className="btn btn-line btn-icon glass" onClick={() => globe.current?.zoomBy(0.8)} aria-label="Zoom out" title="Zoom out"><Minus size={18} /></button>
        </div>

        {hovered && hover && (
          <div className="globe-tip" style={{ left: hover.x, top: hover.y }} role="status">
            <Avatar p={hovered} size={36} />
            <div>
              <b>{displayName(hovered)} <OgBadge n={hovered.member_number} /></b>
              {hovered.headline && <small>{hovered.headline}</small>}
              <small className="row" style={{ gap: 4 }}><MapPin size={12} />{hovered.location}{online.has(hovered.id) && <span className="tip-on">· online</span>}</small>
            </div>
          </div>
        )}

        {members === null && !err && <div className="globe-loading"><div className="spin" /></div>}
        <p className="globe-hint muted">Drag to spin · scroll or pinch to zoom · click a dot to open a profile</p>
      </section>

      {err && <div className="notice" style={{ marginTop: 16 }}>Couldn't load members: {err}</div>}

      {profile && !me?.place && members && (
        <div className="card row wrap live-nudge">
          <Globe2 size={22} aria-hidden="true" />
          <span style={{ flex: 1, minWidth: 200 }}>
            {profile.location ? <>We couldn't place “{profile.location}” on the map. Try “City, Country”, like “Cairo, Egypt”.</> : <>Add your city to show up on the globe.</>}
          </span>
          <Link className="btn btn-blue btn-sm" to="/app/settings">Set location</Link>
        </div>
      )}

      <div className="live-grid">
        <section className="card">
          <h2 className="h3">Online now</h2>
          {onlineMembers.length ? (
            <ul className="live-list">
              {onlineMembers.slice(0, 30).map((m) => (
                <li key={m.id}>
                  <Link to={`/app/u/${m.username}`} className="row" style={{ gap: 12 }}>
                    <span className="av-on"><Avatar p={m} size={40} /></span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <b>{displayName(m)} <OgBadge n={m.member_number} /></b>
                      <small className="muted">{m.location || 'Location not set'}</small>
                    </span>
                  </Link>
                  {m.place && <button className="btn btn-ghost btn-icon" onClick={() => globe.current?.focus(m.place!.lonlat)} aria-label={`Show ${displayName(m)} on the globe`}><Crosshair size={16} /></button>}
                </li>
              ))}
            </ul>
          ) : <p className="muted">No one else is online right now.</p>}
        </section>

        <section className="card">
          <h2 className="h3">Where builders are</h2>
          {topCountries.length ? (
            <ul className="country-bars">
              {topCountries.map(([c, v]) => (
                <li key={c}>
                  <div className="row" style={{ justifyContent: 'space-between' }}>
                    <span>{c}</span>
                    <span className="muted">{fmt(v.n)}{v.on ? <span className="tip-on"> · {v.on} online</span> : null}</span>
                  </div>
                  <div className="bar"><span style={{ width: `${(v.n / maxN) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          ) : <p className="muted">Members appear here once they add a location.</p>}
          {placed.length > mapped.length && <p className="muted" style={{ fontSize: 14, marginBottom: 0 }}>{fmt(placed.length - mapped.length)} member{placed.length - mapped.length === 1 ? '' : 's'} haven't added a location yet.</p>}
        </section>
      </div>
    </div>
  )
}
