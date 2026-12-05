// "Founder's Circle" badge for the first 100 members Forgd accepted. member_number is set by the database on approval.
export const OG_LIMIT = 100
export const CIRCLE = "Founder's Circle"
export const isOG = (n?: number | null) => typeof n === 'number' && n >= 1 && n <= OG_LIMIT
const pad = (n: number) => String(n).padStart(3, '0')

/** Small pill next to a name. `large` shows the full name and member number, for profiles. */
export function OgBadge({ n, large }: { n?: number | null; large?: boolean }) {
  if (!isOG(n)) return null
  const label = `${CIRCLE} member #${n}, one of the first ${OG_LIMIT} members of Forgd`
  return (
    <span className={'og' + (large ? ' og-lg' : '')} title={label} aria-label={label} role="img">
      <svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.6" fill="none" stroke="currentColor" strokeWidth="2.2" /><circle cx="8" cy="8" r="1.9" fill="currentColor" /></svg>
      {large ? CIRCLE : 'Circle'}{large && <span className="og-n">#{pad(n!)}</span>}
    </span>
  )
}
