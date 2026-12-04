export function LogoMark({ size = 30 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="#2f5bff" />
      <path d="M8 23 15 8.5l3.4 7.4 2.5-3.9L25 23z" fill="#fff" />
      <circle cx="23.5" cy="8.5" r="2.4" fill="#ff8a1a" />
    </svg>
  )
}
export function Logo() {
  return <span className="logo"><LogoMark />Forgd</span>
}
