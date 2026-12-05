import { Link } from 'react-router-dom'
import { ArrowRight, Clapperboard, Lock, MessagesSquare, Rocket, Users } from 'lucide-react'
import { Linkedin } from '../components/LinkedinIcon'
import { Logo } from '../components/Logo'
import { HeroArt } from '../components/HeroArt'
import { GetTheApp } from '../components/InstallApp'
import { useAuth } from '../lib/auth'
import { useEffect, useState } from 'react'
import { configured, supabase } from '../lib/supabase'

const FAQ = [
  ['Who is Forgd for?', 'Founders, AI builders, indie hackers, creators and anyone who is all-in on building something of their own. Niche is welcome. Half-hearted is not.'],
  ['Why do I have to apply?', 'Keeping Forgd private keeps it useful. Every application is read by a person, so the people you meet here are serious about building.'],
  ['Is it free?', 'Yes. Forgd is free while it is in beta.'],
  ['Are my messages private?', 'Direct messages and group chats can only be read by the people in them. Access is enforced by the database itself, not just hidden in the app.'],
  ['How does LinkedIn fit in?', 'Every profile carries a one-tap link to connect on LinkedIn, as well as inside Forgd. Sign-in with LinkedIn is coming soon.'],
  ['What can I post?', 'Updates, wins, lessons, questions, short vertical reels, longer videos and full project showcases with a stage and a link.'],
]

export default function Landing() {
  const { session, profile } = useAuth()
  const inApp = Boolean(session && profile)
  // Live count of Founder's Circle spots (first 100 members) still open.
  const [ogLeft, setOgLeft] = useState<number | null>(null)
  useEffect(() => { if (configured) supabase.rpc('og_spots_left').then(({ data, error }) => { if (!error && typeof data === 'number') setOgLeft(data) }) }, [])
  return (
    <div className="lp">
      <div className="lp-nav-wrap">
        <nav className="lp-nav glass" aria-label="Main">
          <Link to="/" aria-label="Forgd home"><Logo /></Link>
          <div className="lp-links">
            <a href="#features">Features</a>
            <a href="#who">Who it's for</a>
            <a href="#how">How it works</a>
            <a href="#faq">FAQ</a>
          </div>
          <span className="spacer-m" />
          {inApp ? (
            <Link className="btn btn-blue" to="/app">Open Forgd</Link>
          ) : (
            <>
              <Link className="btn btn-ghost hide-s" to="/login">Log in</Link>
              <Link className="btn btn-blue" to="/signup">Apply to join</Link>
            </>
          )}
        </nav>
      </div>

      <main>
      <header className="section hero">
        <div className="inner hero-grid">
          <div>
            <span className="pill"><span className="dot" />{ogLeft && ogLeft > 0 ? <><b>{ogLeft} of 100</b>&nbsp;Founder's Circle spots left · the first 100 members, for life</> : 'Applications are open for the first cohort'}</span>
            <h1>Build further,<br /><span className="fade">every single day.</span></h1>
            <p className="lede">Forgd is the private network for founders, AI builders and people who would trade comfort for the dream. Share what you're building, find your people, and talk in private.</p>
            <div className="hero-cta">
              <Link className="btn btn-tan" to="/signup">Apply to join <ArrowRight size={18} /></Link>
              <a className="btn btn-ghost" href="#features">See what's inside</a>
            </div>
            <div className="hero-meta">
              <div className="faces">
                <span style={{ background: 'linear-gradient(135deg,#ff8a1a,#b34a00)' }} />
                <span style={{ background: 'linear-gradient(135deg,#4a72ff,#1a2f8f)' }} />
                <span style={{ background: 'linear-gradient(135deg,#c9cad3,#5b5d6b)' }} />
              </div>
              Invite-only · Every member reviewed · Free in beta
            </div>
            <div className="built-for" aria-label="Built for">
              <span className="mono">Built for</span>
              <span>AI builders</span><span>Founders</span><span>Indie hackers</span><span>Creators</span>
            </div>
          </div>
          <HeroArt />
        </div>
      </header>

      <section className="section" id="features">
        <div className="inner">
          <div className="sec-head">
            <span className="mono">What's inside</span>
            <h2>Everything a builder needs. Nothing a doom-scroller wants.</h2>
            <p>A feed made of work, not noise: progress, launches, lessons, and the people behind them.</p>
          </div>
          <div className="bento">
            <article className="feat hl w4">
              <span className="ico"><Lock size={22} /></span>
              <div className="mock" aria-hidden="true">
                <div className="bub">Saw your agent demo. How are you handling evals?</div>
                <div className="bub me">Custom harness. Want to jump on a call Thursday?</div>
                <div className="bub">Yes. Sending the deck now.</div>
              </div>
              <h3>Private messages</h3>
              <p>One-to-one chats that only the two of you can read, live and instant, with images and video.</p>
            </article>
            <article className="feat">
              <span className="ico"><MessagesSquare size={22} /></span>
              <div className="mini" aria-hidden="true"><div className="stackav"><span style={{ background: '#ff8a1a', color: '#1b0f02' }}>AK</span><span style={{ background: '#2f5bff' }}>MR</span><span style={{ background: '#5b5d6b' }}>JS</span><span style={{ background: '#1a2f8f' }}>LN</span><span style={{ background: '#2a2c36' }}>+9</span></div></div>
              <h3>Group chats</h3>
              <p>Spin up a room for your co-founders, your niche, or your accountability crew.</p>
            </article>
            <article className="feat">
              <span className="ico"><Clapperboard size={22} /></span>
              <div className="mini" aria-hidden="true" style={{ alignItems: 'flex-end' }}><div className="phone" /><div className="phone b" /></div>
              <h3>Reels and videos</h3>
              <p>Build in public with short vertical reels and longer demos.</p>
            </article>
            <article className="feat">
              <span className="ico"><Rocket size={22} /></span>
              <div className="mini" aria-hidden="true"><div className="minicard"><div className="row" style={{ justifyContent: 'space-between' }}><b>Your project</b><span className="tag tag-tan" style={{ fontSize: 12 }}>Launched</span></div><div className="muted" style={{ marginTop: 4 }}>yourproduct.com</div></div></div>
              <h3>Project showcase</h3>
              <p>Share what you shipped with its stage, from idea to raising, and a link people can try.</p>
            </article>
            <article className="feat">
              <span className="ico"><Linkedin size={22} /></span>
              <div className="mini" aria-hidden="true"><div className="minicard row" style={{ gap: 10 }}><div className="stackav"><span style={{ background: '#2f5bff' }}>YO</span></div><span style={{ flex: 1 }}><b>A member</b><br /><span className="muted">Founder</span></span><span className="btn btn-blue btn-sm" style={{ pointerEvents: 'none' }}>Connect</span></div></div>
              <h3>Connect on LinkedIn</h3>
              <p>Every profile links to LinkedIn, so the best conversations reach your professional network in one tap.</p>
            </article>
            <article className="feat w3" style={{ gridColumn: 'span 6' }}>
              <span className="ico"><Users size={22} /></span>
              <div className="mini" aria-hidden="true">{['AI agents', 'SaaS', 'Fintech', 'Design', 'Growth', 'Hardware', 'Creators', 'Web3', 'Health'].map((t) => <span className="tag" key={t}>{t}</span>)}</div>
              <h3>A directory of people who actually build</h3>
              <p>Search members by niche, skill and what they're working on. Find a co-founder, a first customer, or someone a year ahead of you.</p>
            </article>
          </div>
        </div>
      </section>

      <section className="section" id="who">
        <div className="inner">
          <span className="mono">Who it's for</span>
          <p className="manifesto" style={{ marginTop: 18 }}>
            For the ones who build at midnight <span>and ship before breakfast.</span> Who chose the hard road on purpose. <span>Who are a little obsessed, a little niche, and</span> <em>all in on the dream.</em>
          </p>
        </div>
      </section>

      <section className="section" id="how">
        <div className="inner">
          <div className="sec-head">
            <span className="mono">How it works</span>
            <h2>Three steps in.</h2>
          </div>
          <div className="steps">
            <div className="step"><div className="n">01</div><h3>Apply</h3><p>Create an account and tell us what you're building and what you'd sacrifice to make it happen.</p></div>
            <div className="step"><div className="n">02</div><h3>Get approved</h3><p>A person reviews every application. You'll get in as soon as you're approved.</p></div>
            <div className="step"><div className="n" style={{ color: 'var(--tan)' }}>03</div><h3>Build in public</h3><p>Post your progress, share reels, message other members, and start group chats.</p></div>
          </div>
        </div>
      </section>

      <section className="section" id="faq">
        <div className="inner">
          <div className="sec-head"><span className="mono">FAQ</span><h2>Questions, answered.</h2></div>
          <div className="faq">
            {FAQ.map(([q, a]) => (
              <details key={q}><summary>{q}</summary><p>{a}</p></details>
            ))}
          </div>
        </div>
      </section>

      <section className="section" style={{ paddingTop: 0 }}>
        <div className="inner cta-band">
          <h2>Your people are already building.</h2>
          <p>Join the founders, builders and dreamers doing the work, every single day.</p>
          {ogLeft !== null && ogLeft > 0 && <div className="og-meter" role="img" aria-label={`${100 - ogLeft} of 100 Founder's Circle spots taken`}><div className="og-meter-bar"><span style={{ width: `${100 - ogLeft}%` }} /></div><span><b>{ogLeft}</b> Founder's Circle spots left</span></div>}
          <Link className="btn btn-tan" style={{ minHeight: 54, padding: '0 30px', fontSize: 17 }} to="/signup">Apply to join <ArrowRight size={18} /></Link>
          <GetTheApp />
        </div>
      </section>

      </main>

      <footer className="footer">
        <div className="inner">
          <Logo />
          <span>The private network for builders.</span>
          <span className="spacer" />
          <a href="#features">Features</a>
          <a href="#faq">FAQ</a>
          <Link to="/login">Log in</Link>
          <Link to="/terms">Terms</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/guidelines">Guidelines</Link>
          <span>© {new Date().getFullYear()} Forgd Society</span>
        </div>
      </footer>
    </div>
  )
}
