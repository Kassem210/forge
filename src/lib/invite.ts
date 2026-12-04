// Invite links look like /signup?ref=<username>. The ref is remembered on this device
// until the new account is linked to whoever invited them.
const KEY = 'forgd_ref'

export function captureRef() {
  try {
    const r = new URLSearchParams(window.location.search).get('ref')
    if (r && /^[a-z0-9_]{3,24}$/i.test(r)) localStorage.setItem(KEY, r.toLowerCase())
  } catch { /* storage unavailable */ }
}
export function storedRef(): string | null {
  try { return localStorage.getItem(KEY) } catch { return null }
}
export function clearRef() {
  try { localStorage.removeItem(KEY) } catch { /* ignore */ }
}
export const inviteUrl = (username: string) => window.location.origin + import.meta.env.BASE_URL + 'signup?ref=' + encodeURIComponent(username)
