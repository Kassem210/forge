// "OG" badge for the first 100 members Forge accepted. member_number is set by the database on approval.
export const OG_LIMIT = 100
export const isOG = (n?: number | null) => typeof n === 'number' && n >= 1 && n <= OG_LIMIT
const pad = (n: number) => String(n).padStart(3, '0')

/** Small pill next to a name. `large` adds the member number, for profiles. */
export function OgBadge({ n, large }: { n?: number | null; large?: boolean }) {
  if (!isOG(n)) return null
  const label = `OG member #${n}, one of the first ${OG_LIMIT} members of Forge`
  return (
    <span className={'og' + (large ? ' og-lg' : '')} title={label} aria-label={label} role="img">
      <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.2l1.9 3.9 4.3.6-3.1 3 .7 4.3L8 11l-3.8 2 .7-4.3-3.1-3 4.3-.6z" fill="currentColor" /></svg>
      OG{large && <span className="og-n">#{pad(n!)}</span>}
    </span>
  )
}
