import { displayName } from '../lib/util'

type P = { full_name?: string | null; username?: string | null; avatar_url?: string | null; id?: string } | null | undefined

function hue(s: string) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return h }

export function Avatar({ p, size = 40 }: { p: P; size?: number }) {
  const name = displayName(p)
  const ini = name.replace('@', '').split(/\s+/).map((w) => w[0] || '').join('').slice(0, 2).toUpperCase() || '?'
  const h = hue(p?.id || name)
  return (
    <span className="av" style={{ width: size, height: size, fontSize: size * 0.38, background: `linear-gradient(135deg, hsl(${h} 70% 50%), hsl(${(h + 40) % 360} 70% 32%))` }}>
      {p?.avatar_url ? <img src={p.avatar_url} alt="" loading="lazy" /> : ini}
    </span>
  )
}
