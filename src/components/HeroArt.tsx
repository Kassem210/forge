import { Lock, Sparkles } from 'lucide-react'

export function HeroArt() {
  return (
    <div className="hero-art" aria-hidden="true">
      <svg className="scene" viewBox="0 0 600 600">
        <defs>
          <radialGradient id="sph" cx="38%" cy="32%" r="75%">
            <stop offset="0" stopColor="#8fa8ff" />
            <stop offset=".35" stopColor="#3d66ff" />
            <stop offset=".8" stopColor="#2347d6" />
            <stop offset="1" stopColor="#16268a" />
          </radialGradient>
          <filter id="blur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="40" /></filter>
          <radialGradient id="fadeg" cx="62%" cy="62%" r="50%">
            <stop offset=".45" stopColor="#fff" />
            <stop offset=".95" stopColor="#000" />
          </radialGradient>
          <mask id="fade"><rect x="0" y="0" width="600" height="600" fill="url(#fadeg)" /></mask>
          <linearGradient id="hill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#15161c" />
            <stop offset="1" stopColor="#0b0c0f" />
          </linearGradient>
        </defs>
        <circle cx="360" cy="270" r="210" fill="#2f5bff" opacity=".55" filter="url(#blur)" />
        <circle cx="360" cy="270" r="272" fill="none" stroke="rgba(255,255,255,.12)" strokeWidth="1.5" />
        <circle cx="360" cy="270" r="330" fill="none" stroke="rgba(255,255,255,.05)" strokeWidth="1" />
        <circle cx="90" cy="300" r="5" fill="#c7d2ff" />
        <circle cx="560" cy="122" r="3.5" fill="#ff8a1a" />
        <circle cx="360" cy="270" r="196" fill="url(#sph)" />
        <ellipse cx="300" cy="190" rx="70" ry="50" fill="#fff" opacity=".12" />
        <g mask="url(#fade)"><path d="M0 600 C130 585 290 530 420 452 C465 426 540 432 600 462 L600 600Z" fill="url(#hill)" />
        <path d="M0 600 C130 585 290 530 420 452 C465 426 540 432 600 462" fill="none" stroke="rgba(120,150,255,.35)" strokeWidth="1.5" /></g>
        <g stroke="#0b0c0f" strokeLinecap="round" strokeLinejoin="round" fill="none">
          <path d="M424 382 L410 414 L404 448" strokeWidth="17" />
          <path d="M424 382 L444 412 L452 446" strokeWidth="17" />
          <path d="M428 318 L424 384" strokeWidth="30" />
          <path d="M430 326 L414 354 L408 378" strokeWidth="12" />
          <path d="M432 326 L456 300 L470 266" strokeWidth="12" />
          <path d="M470 270 L473 176" strokeWidth="4" />
        </g>
        <rect x="402" y="318" width="20" height="44" rx="8" fill="#0b0c0f" />
        <circle cx="431" cy="294" r="17" fill="#0b0c0f" />
        <path d="M473 176 L526 192 L473 210Z" fill="#ff8a1a" />
      </svg>

      <div className="float glass f1">
        <div className="row" style={{ gap: 8 }}><Lock size={14} color="#9db2ff" /><span className="muted" style={{ fontSize: 12 }}>Private message</span></div>
        <div style={{ marginTop: 4 }}><b>Want to co-build the MVP?</b></div>
      </div>
      <div className="float glass f2">
        <div className="row" style={{ gap: 8 }}>
          <span style={{ width: 8, height: 8, borderRadius: 9, background: '#35c98a', boxShadow: '0 0 10px #35c98a' }} />
          <b>AI builders</b><span className="muted">· group chat</span>
        </div>
      </div>
      <div className="float glass f3">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <span className="mono" style={{ fontSize: 10 }}>Project update</span>
          <span className="tag tag-tan" style={{ fontSize: 11, padding: '2px 8px', fontWeight: 700 }}>LAUNCHED</span>
        </div>
        <div style={{ marginTop: 8 }}><span className="big-num">Day 47</span> <span className="muted">of building</span></div>
        <div className="bars">{[38, 52, 44, 66, 58, 74, 100].map((h, i) => <i key={i} style={{ height: h + '%' }} />)}</div>
      </div>
      <div className="float glass f4">
        <div className="row" style={{ gap: 8 }}><Sparkles size={14} color="#ff8a1a" /><b>Shipped v1 today</b></div>
      </div>
    </div>
  )
}
