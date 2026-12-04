// Interactive 3D globe on a 2D canvas: drag to spin, scroll or pinch to zoom.
// Land, borders and graticule come from world-atlas 50m, pre-simplified (src/data/world.json) so it animates smoothly.
// Members are amber dots; members online right now glow and pulse yellow, with arcs between them.
import { geoArea, geoBounds, geoCentroid, geoContains, geoGraticule10, geoInterpolate, geoOrthographic, geoPath, geoRotation } from 'd3-geo'
import type { Feature, FeatureCollection, GeoJsonProperties, Geometry, MultiLineString, MultiPolygon, Polygon } from 'geojson'
import { feature, mesh } from 'topojson-client'
import type { Topology, GeometryCollection } from 'topojson-specification'
import countries50 from '../data/world.json'
import type { LonLat } from './places'

export type GlobePoint = { id: string; lonlat: LonLat; online: boolean }
type Hit = { id: string; x: number; y: number }
type Opts = { onHover?: (hit: Hit | null) => void; onClick?: (id: string) => void }

const topo = countries50 as unknown as Topology<{ countries: GeometryCollection; land: GeometryCollection }>
const COUNTRIES = feature(topo, topo.objects.countries) as FeatureCollection<Geometry, GeoJsonProperties>
const LAND = feature(topo, topo.objects.land)
const BORDERS = mesh(topo, topo.objects.countries, (a, b) => a !== b) as MultiLineString
const GRATICULE = geoGraticule10()

/** Country name → centroid of its largest landmass (so France isn't placed in the Atlantic). */
export function countryCenters(): { centers: Map<string, LonLat>; names: string[] } {
  const centers = new Map<string, LonLat>()
  const names: string[] = []
  for (const f of COUNTRIES.features) {
    const name = f.properties?.name as string | undefined
    if (!name || !f.geometry) continue
    let g: Feature<Polygon | MultiPolygon> = f as Feature<Polygon | MultiPolygon>
    if (f.geometry.type === 'MultiPolygon') {
      const polys = f.geometry.coordinates.map((c) => ({ type: 'Polygon' as const, coordinates: c }))
      const big = polys.reduce((a, b) => (geoArea(b) > geoArea(a) ? b : a))
      g = { type: 'Feature', properties: {}, geometry: big }
    }
    centers.set(name.toLowerCase(), geoCentroid(g) as LonLat)
    names.push(name)
  }
  return { centers, names }
}

// Which country a point falls in (bounding boxes first, so it stays fast).
let boxes: { name: string; f: Feature; b: [[number, number], [number, number]] }[] | null = null
const countryCache = new Map<string, string | null>()
export function countryAt(ll: LonLat): string | null {
  const k = `${ll[0].toFixed(2)},${ll[1].toFixed(2)}`
  if (countryCache.has(k)) return countryCache.get(k)!
  boxes ??= COUNTRIES.features.filter((f) => f.properties?.name && f.geometry).map((f) => ({ name: f.properties!.name as string, f, b: geoBounds(f) as [[number, number], [number, number]] }))
  let hit: string | null = null
  for (const x of boxes) {
    const [[w, s], [e, n]] = x.b
    const inLon = w <= e ? ll[0] >= w && ll[0] <= e : ll[0] >= w || ll[0] <= e
    if (inLon && ll[1] >= s && ll[1] <= n && geoContains(x.f, ll)) { hit = x.name; break }
  }
  countryCache.set(k, hit)
  return hit
}

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

// Pre-rendered glow sprite: drawing an image is far cheaper than a gradient per dot.
function glowSprite(size: number, core: string, mid: string) {
  const c = document.createElement('canvas')
  c.width = c.height = size
  const g = c.getContext('2d')!
  const r = size / 2
  const grad = g.createRadialGradient(r, r, 0, r, r, r)
  grad.addColorStop(0, core)
  grad.addColorStop(0.18, mid)
  grad.addColorStop(0.45, 'rgba(255,190,40,.22)')
  grad.addColorStop(1, 'rgba(255,170,20,0)')
  g.fillStyle = grad
  g.fillRect(0, 0, size, size)
  return c
}

export function createGlobe(canvas: HTMLCanvasElement, opts: Opts = {}) {
  const ctx = canvas.getContext('2d')!
  const sprite = glowSprite(128, 'rgba(255,255,235,1)', 'rgba(255,214,64,.95)')
  let points: GlobePoint[] = []
  let rot: [number, number] = [-30, -22] // centred near Africa / Middle East / Europe
  let zoom = 1
  let vel = 0
  let alive = true
  let raf = 0
  let last = performance.now()
  let idleUntil = 0
  let visible = true
  let screen: (Hit & { z: number })[] = []
  const bursts = new Map<string, number>() // id → time they came online
  const arcs: { a: LonLat; b: LonLat; t0: number; ms: number }[] = []
  let nextArc = 0
  let wasOnline = new Set<string>()

  const proj = geoOrthographic().clipAngle(90).precision(0.7)
  const mapCanvas = document.createElement('canvas')
  const cache: { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D; key: { r0: number; r1: number; R: number; w: number; h: number } | null } =
    { canvas: mapCanvas, ctx: mapCanvas.getContext('2d')!, key: null }
  let dragging = false
  const coarse = matchMedia('(pointer: coarse)').matches // phones: redraw the map less often

  function size() {
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    const r = canvas.getBoundingClientRect()
    const w = Math.max(1, Math.round(r.width * dpr)), h = Math.max(1, Math.round(r.height * dpr))
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h }
    return { w, h, dpr }
  }

  // Project with optional altitude (for arcs). Returns screen x/y and depth (>0 = front).
  function project(ll: LonLat, R: number, cx: number, cy: number, alt = 0) {
    const [l, p] = geoRotation(rot)(ll).map((d) => (d * Math.PI) / 180)
    const k = R * (1 + alt)
    return { x: cx + k * Math.cos(p) * Math.sin(l), y: cy - k * Math.sin(p), z: Math.cos(p) * Math.cos(l) }
  }

  function draw(now: number) {
    if (!alive) return
    raf = requestAnimationFrame(draw)
    if (!visible) { last = now; return }
    const dt = Math.min(64, now - last); last = now
    const still = reduced()

    // Spin: user momentum first, then gentle auto-rotation once idle.
    if (Math.abs(vel) > 0.001) { rot[0] += vel * dt; vel *= Math.pow(0.94, dt / 16) }
    else if (!still && now > idleUntil) rot[0] += dt * 0.003

    const { w, h, dpr } = size()
    const narrow = w / dpr < 560 // leave room for the stat chips on phones
    const R = Math.min(w, h) * (narrow ? 0.41 : 0.43) * zoom, cx = w / 2, cy = h / 2 + (narrow ? 24 * dpr : 0)
    ctx.clearRect(0, 0, w, h)

    // The map (halo, ocean, land, borders) is the expensive part. Render it to a cached layer and
    // only redraw when the view has moved enough to notice; dots and arcs redraw every frame.
    const key = { r0: rot[0], r1: rot[1], R, w, h }
    if (!cache.key || cache.key.w !== w || cache.key.h !== h || Math.abs(cache.key.R - R) > 0.5 ||
        Math.abs(cache.key.r1 - key.r1) > 0.02 || Math.abs(((cache.key.r0 - key.r0 + 540) % 360) - 180) > (dragging ? 0 : coarse ? 0.3 : 0.15)) {
      renderMap(R, cx, cy, w, h, dpr)
      cache.key = key
    }
    ctx.drawImage(cache.canvas, 0, 0)
    // Dots are positioned for the rotation the map was drawn at, so they never drift off the land.
    const liveRot = rot
    rot = [cache.key.r0, cache.key.r1]

    // Arcs between members who are online, travelling over the surface.
    const online = points.filter((p) => p.online)
    if (!still && online.length >= 2 && now > nextArc && arcs.length < 6) {
      const a = online[Math.floor(Math.random() * online.length)]
      let b = online[Math.floor(Math.random() * online.length)]
      if (b.id === a.id) b = online[(online.indexOf(a) + 1) % online.length]
      arcs.push({ a: a.lonlat, b: b.lonlat, t0: now, ms: 2600 })
      nextArc = now + 900 + Math.random() * 1400
    }
    ctx.save()
    ctx.globalCompositeOperation = 'lighter'
    for (let i = arcs.length - 1; i >= 0; i--) {
      const arc = arcs[i]
      const t = (now - arc.t0) / arc.ms
      if (t >= 1.35) { arcs.splice(i, 1); continue }
      const interp = geoInterpolate(arc.a, arc.b)
      const dist = Math.acos(clamp(Math.sin(arc.a[1] * Math.PI / 180) * Math.sin(arc.b[1] * Math.PI / 180) + Math.cos(arc.a[1] * Math.PI / 180) * Math.cos(arc.b[1] * Math.PI / 180) * Math.cos((arc.b[0] - arc.a[0]) * Math.PI / 180), -1, 1))
      const lift = 0.04 + dist * 0.12
      const head = clamp(t, 0, 1), tail = clamp(t - 0.35, 0, 1)
      const N = 48
      let prev: { x: number; y: number; z: number } | null = null
      for (let s = 0; s <= N; s++) {
        const u = tail + (head - tail) * (s / N)
        const p = project(interp(u) as LonLat, R, cx, cy, lift * Math.sin(Math.PI * u))
        const front = p.z > 0 || Math.hypot(p.x - cx, p.y - cy) > R
        if (prev && front) {
          const a = (s / N) * 0.9
          ctx.strokeStyle = `rgba(255,200,60,${a})`
          ctx.lineWidth = dpr * 1.6
          ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(p.x, p.y); ctx.stroke()
        }
        prev = front ? p : null
      }
    }

    // Members.
    const pulse = (id: string) => {
      let h = 0; for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) | 0
      return ((h >>> 0) % 1000) / 1000
    }
    screen = []
    for (const pt of points) {
      const p = project(pt.lonlat, R, cx, cy)
      if (p.z <= 0.02) continue
      const fade = clamp(p.z * 2.2, 0, 1)
      screen.push({ id: pt.id, x: p.x / dpr, y: p.y / dpr, z: p.z })
      if (pt.online) {
        const ph = still ? 0.5 : ((now / 2400 + pulse(pt.id)) % 1)
        const s = (26 + 6 * Math.sin(ph * Math.PI * 2)) * dpr * Math.sqrt(zoom)
        ctx.globalAlpha = fade
        ctx.drawImage(sprite, p.x - s, p.y - s, s * 2, s * 2)
        // expanding ring
        if (!still) {
          ctx.beginPath(); ctx.arc(p.x, p.y, (4 + ph * 18) * dpr, 0, Math.PI * 2)
          ctx.strokeStyle = `rgba(255,214,64,${(1 - ph) * 0.6 * fade})`; ctx.lineWidth = dpr * 1.2; ctx.stroke()
        }
        // came online: a bright burst
        const b = bursts.get(pt.id)
        if (b !== undefined) {
          const bt = (now - b) / 1400
          if (bt >= 1) bursts.delete(pt.id)
          else { const bs = (20 + bt * 90) * dpr; ctx.globalAlpha = (1 - bt) * fade; ctx.drawImage(sprite, p.x - bs, p.y - bs, bs * 2, bs * 2) }
        }
        ctx.globalAlpha = fade
        ctx.fillStyle = '#fffbe6'
        ctx.beginPath(); ctx.arc(p.x, p.y, 2.4 * dpr, 0, Math.PI * 2); ctx.fill()
      } else {
        ctx.globalAlpha = fade * 0.8
        const s = 7 * dpr
        ctx.drawImage(sprite, p.x - s, p.y - s, s * 2, s * 2)
        ctx.fillStyle = 'rgba(255,190,70,.9)'
        ctx.beginPath(); ctx.arc(p.x, p.y, 1.5 * dpr, 0, Math.PI * 2); ctx.fill()
      }
    }
    ctx.restore()
    ctx.globalAlpha = 1
    rot = liveRot
  }

  function renderMap(R: number, cx: number, cy: number, w: number, h: number, dpr: number) {
    const c = cache.canvas
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h }
    const m = cache.ctx
    m.clearRect(0, 0, w, h)
    // Atmosphere: royal-blue halo, brightest at the limb.
    const halo = m.createRadialGradient(cx, cy, R * 0.92, cx, cy, R * 1.28)
    halo.addColorStop(0, 'rgba(47,91,255,.55)')
    halo.addColorStop(0.25, 'rgba(47,91,255,.22)')
    halo.addColorStop(1, 'rgba(47,91,255,0)')
    m.fillStyle = halo
    m.beginPath(); m.arc(cx, cy, R * 1.28, 0, Math.PI * 2); m.fill()
    // Ocean, lit from the upper left.
    const sea = m.createRadialGradient(cx - R * 0.4, cy - R * 0.45, R * 0.05, cx, cy, R)
    sea.addColorStop(0, '#1b2a63'); sea.addColorStop(0.55, '#0e1638'); sea.addColorStop(1, '#070a1a')
    m.fillStyle = sea
    m.beginPath(); m.arc(cx, cy, R, 0, Math.PI * 2); m.fill()

    proj.scale(R).translate([cx, cy]).rotate([rot[0], rot[1], 0])
    const path = geoPath(proj, m)
    m.beginPath(); path(GRATICULE); m.strokeStyle = 'rgba(160,180,255,.07)'; m.lineWidth = dpr * 0.7; m.stroke()
    // Land with a subtle top-left light, then coastlines and borders.
    const land = m.createLinearGradient(cx - R, cy - R, cx + R, cy + R)
    land.addColorStop(0, '#3554b8'); land.addColorStop(1, '#1a2a66')
    m.beginPath(); path(LAND); m.fillStyle = land; m.fill()
    m.strokeStyle = 'rgba(170,190,255,.55)'; m.lineWidth = dpr * 0.6; m.stroke()
    m.beginPath(); path(BORDERS); m.strokeStyle = 'rgba(200,215,255,.22)'; m.lineWidth = dpr * 0.5; m.stroke()
    // Limb shading gives the sphere depth.
    const limb = m.createRadialGradient(cx, cy, R * 0.6, cx, cy, R)
    limb.addColorStop(0, 'rgba(5,7,16,0)'); limb.addColorStop(1, 'rgba(5,7,16,.55)')
    m.fillStyle = limb
    m.beginPath(); m.arc(cx, cy, R, 0, Math.PI * 2); m.fill()
  }

  // ---- input ----
  const ptrs = new Map<number, { x: number; y: number }>()
  let pinch = 0
  let moved = 0
  let lastMove = { x: 0, t: 0 }
  const degPerPx = () => 0.25 / zoom

  function hitTest(x: number, y: number) {
    let best: Hit | null = null, bd = 16
    for (const s of screen) { const d = Math.hypot(s.x - x, s.y - y); if (d < bd) { bd = d; best = { id: s.id, x: s.x, y: s.y } } }
    return best
  }
  const local = (e: PointerEvent | WheelEvent) => { const r = canvas.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top } }

  function down(e: PointerEvent) {
    canvas.setPointerCapture(e.pointerId)
    dragging = true
    ptrs.set(e.pointerId, local(e)); moved = 0; vel = 0
    lastMove = { x: e.clientX, t: performance.now() }
    if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y) }
  }
  function move(e: PointerEvent) {
    const p = local(e)
    const prev = ptrs.get(e.pointerId)
    if (!prev) { const hit = hitTest(p.x, p.y); canvas.style.cursor = hit ? 'pointer' : 'grab'; opts.onHover?.(hit); return }
    if (ptrs.size === 2) {
      ptrs.set(e.pointerId, p)
      const [a, b] = [...ptrs.values()]
      const d = Math.hypot(a.x - b.x, a.y - b.y)
      if (pinch) zoom = clamp(zoom * (d / pinch), 0.85, 3)
      pinch = d; moved += 10
      return
    }
    const dx = p.x - prev.x, dy = p.y - prev.y
    moved += Math.abs(dx) + Math.abs(dy)
    rot = [rot[0] + dx * degPerPx(), clamp(rot[1] - dy * degPerPx(), -70, 70)]
    const t = performance.now()
    if (t > lastMove.t) vel = ((e.clientX - lastMove.x) * degPerPx()) / Math.max(8, t - lastMove.t)
    lastMove = { x: e.clientX, t }
    ptrs.set(e.pointerId, p)
    idleUntil = t + 3500
    canvas.style.cursor = 'grabbing'
    opts.onHover?.(null)
  }
  function up(e: PointerEvent) {
    const p = local(e)
    ptrs.delete(e.pointerId)
    dragging = ptrs.size > 0
    if (ptrs.size < 2) pinch = 0
    if (performance.now() - lastMove.t > 80) vel = 0
    idleUntil = performance.now() + 3500
    canvas.style.cursor = 'grab'
    if (moved < 6) {
      const hit = hitTest(p.x, p.y)
      if (hit) opts.onClick?.(hit.id)
      if (e.pointerType !== 'mouse') opts.onHover?.(hit)
    }
  }
  function wheel(e: WheelEvent) {
    e.preventDefault()
    zoom = clamp(zoom * Math.exp(-e.deltaY * 0.0015), 0.85, 3)
    idleUntil = performance.now() + 3500
  }
  const leave = () => opts.onHover?.(null)
  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)
  canvas.addEventListener('pointerleave', leave)
  canvas.addEventListener('wheel', wheel, { passive: false })
  canvas.style.touchAction = 'none'
  canvas.style.cursor = 'grab'

  // Pause drawing when the globe is off-screen or the tab is hidden.
  const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting && !document.hidden })
  io.observe(canvas)
  const vis = () => { visible = !document.hidden }
  document.addEventListener('visibilitychange', vis)

  raf = requestAnimationFrame(draw)

  return {
    setPoints(next: GlobePoint[]) {
      const now = performance.now()
      const on = new Set(next.filter((p) => p.online).map((p) => p.id))
      if (wasOnline.size || points.length) on.forEach((id) => { if (!wasOnline.has(id)) bursts.set(id, now) })
      wasOnline = on
      points = next
    },
    /** Turn the globe to face a place. */
    focus(ll: LonLat) {
      const from: [number, number] = [...rot]
      const to: [number, number] = [-ll[0], clamp(-ll[1], -70, 70)]
      // shortest way round
      let d = ((to[0] - from[0] + 540) % 360) - 180
      const t0 = performance.now(), ms = reduced() ? 1 : 1100
      vel = 0; idleUntil = t0 + ms + 4000
      const step = () => {
        const t = clamp((performance.now() - t0) / ms, 0, 1), e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2
        rot = [from[0] + d * e, from[1] + (to[1] - from[1]) * e]
        if (t < 1 && alive) requestAnimationFrame(step)
      }
      d = d === -180 ? 180 : d
      step()
    },
    zoomBy(f: number) { zoom = clamp(zoom * f, 0.85, 3); idleUntil = performance.now() + 3500 },
    destroy() {
      alive = false
      cancelAnimationFrame(raf)
      io.disconnect()
      document.removeEventListener('visibilitychange', vis)
      canvas.removeEventListener('pointerdown', down)
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerup', up)
      canvas.removeEventListener('pointercancel', up)
      canvas.removeEventListener('pointerleave', leave)
      canvas.removeEventListener('wheel', wheel)
    },
  }
}
