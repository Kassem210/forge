import { Download, MonitorDown } from 'lucide-react'
import { platform, useInstall } from '../lib/install'

/** Button that installs Forge as a desktop/phone app. Renders nothing when installing isn't possible from here. */
export function InstallButton({ className = 'btn btn-line', label = 'Install app' }: { className?: string; label?: string }) {
  const { canPrompt, installed, install } = useInstall()
  if (installed || !canPrompt) return null
  return <button className={className} onClick={install}><Download size={18} />{label}</button>
}

function Steps() {
  const p = platform()
  if (p === 'ios') return <p className="muted">On iPhone or iPad: tap <b>Share</b> in Safari, then <b>Add to Home Screen</b>.</p>
  if (p === 'mac-safari') return <p className="muted">In Safari on Mac: open the <b>File</b> menu (or the Share button) and choose <b>Add to Dock</b>.</p>
  return (
    <p className="muted">
      In <b>Chrome</b> or <b>Edge</b> on Mac or Windows: click the install icon <MonitorDown size={15} style={{ verticalAlign: '-2px' }} /> at the right end of the address bar,
      or open the browser menu and choose <b>Install Forge</b> (in Chrome it may sit under <b>Cast, save and share</b>).
    </p>
  )
}

/** Settings card: one-click install where the browser allows it, otherwise steps for this device. */
export function InstallCard() {
  const { canPrompt, installed, install } = useInstall()
  return (
    <div className="card stack" style={{ marginTop: 20 }}>
      <h2 style={{ fontSize: 20 }}>Forge app</h2>
      {installed ? (
        <p className="muted">You're using the Forge app. Open it any time from your Dock, Start menu or home screen.</p>
      ) : (
        <>
          <p className="muted">Install Forge on your Mac, Windows PC or phone. It gets its own icon and window, opens straight to your feed, and stays up to date by itself.</p>
          {canPrompt ? <button className="btn btn-blue" style={{ alignSelf: 'flex-start' }} onClick={install}><Download size={18} />Install Forge</button> : <Steps />}
        </>
      )}
    </div>
  )
}

/** Landing-page block. */
export function GetTheApp() {
  const { canPrompt, installed, install } = useInstall()
  if (installed) return null
  return (
    <div className="get-app">
      <span className="mono">Desktop and mobile</span>
      <h3>Forge on your Mac, PC and phone.</h3>
      <p className="muted">Install Forge as an app with its own icon and window. No app store, always up to date.</p>
      {canPrompt ? <button className="btn btn-line" onClick={install}><Download size={18} />Install the app</button> : <Steps />}
    </div>
  )
}
