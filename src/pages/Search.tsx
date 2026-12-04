import { useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Search as SearchIcon } from 'lucide-react'
import { Avatar } from '../components/Avatar'
import { OgBadge } from '../components/OgBadge'
import { supabase } from '../lib/supabase'
import type { Post, Profile } from '../lib/types'
import { displayName, getProfiles, primeProfile, timeAgo } from '../lib/util'
import { useAuth } from '../lib/auth'

// Keep only characters that are safe inside a PostgREST filter.
const clean = (s: string) => s.replace(/[^\p{L}\p{N}\s\-_'&@#+.]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 60)

type Hit = Pick<Post, 'id' | 'author_id' | 'kind' | 'title' | 'body' | 'created_at'>

export default function Search() {
  const { profile } = useAuth()
  const [params, setParams] = useSearchParams()
  const [q, setQ] = useState(params.get('q') || '')
  const [people, setPeople] = useState<Profile[] | null>(null)
  const [posts, setPosts] = useState<Hit[] | null>(null)
  const [authors, setAuthors] = useState<Record<string, Profile>>({})
  const seq = useRef(0)

  useEffect(() => {
    const term = clean(q)
    const t = window.setTimeout(async () => {
      setParams(term ? { q: term } : {}, { replace: true })
      if (term.length < 2) { setPeople(null); setPosts(null); return }
      const n = ++seq.current
      const like = `*${term.replace(/\./g, ' ')}*`
      const tag = /^[\p{L}\p{N}\-_+#]+$/u.test(term) ? `,tags.cs.{${term}}` : ''
      const [pr, po] = await Promise.all([
        supabase.from('profiles').select('*').eq('status', 'member').eq('onboarded', true)
          .or(`full_name.ilike.${like},username.ilike.${like},headline.ilike.${like},building.ilike.${like},location.ilike.${like}${tag}`).limit(24),
        supabase.from('posts').select('id,author_id,kind,title,body,created_at')
          .or(`body.ilike.${like},title.ilike.${like}`).order('created_at', { ascending: false }).limit(24),
      ])
      if (n !== seq.current) return
      const ppl = ((pr.data || []) as Profile[]).filter((p) => p.id !== profile?.id)
      ppl.forEach(primeProfile)
      const hits = (po.data || []) as Hit[]
      setAuthors(await getProfiles(hits.map((h) => h.author_id)))
      setPeople(ppl); setPosts(hits)
    }, 250)
    return () => window.clearTimeout(t)
  }, [q, setParams, profile?.id])

  const term = clean(q)
  const projects = posts?.filter((p) => p.kind === 'project') || []
  const other = posts?.filter((p) => p.kind !== 'project') || []
  const none = people && posts && !people.length && !posts.length

  const PostHits = ({ list }: { list: Hit[] }) => (
    <ul className="hits">
      {list.map((h) => {
        const a = authors[h.author_id]
        return (
          <li key={h.id}><Link to={`/app/p/${h.id}`} className="row" style={{ gap: 12, alignItems: 'flex-start' }}>
            <Avatar p={a} size={36} />
            <span style={{ flex: 1, minWidth: 0 }}>
              <b>{h.title || displayName(a)}</b>
              <span className="hit-body">{h.body}</span>
              <small className="muted">{h.title ? displayName(a) + ' · ' : ''}{timeAgo(h.created_at)}</small>
            </span>
          </Link></li>
        )
      })}
    </ul>
  )

  return (
    <div className="page">
      <div className="page-head"><div><h1>Search</h1><p>Find members, posts and projects.</p></div></div>
      <label className="search-big">
        <SearchIcon size={20} aria-hidden="true" />
        <span className="sr-only">Search Forgd</span>
        <input autoFocus type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Try “AI agents”, “Cairo”, “fintech” or a name" />
      </label>
      {term.length < 2 ? <p className="muted">Type at least 2 letters. Search looks at names, headlines, what people are building, locations, niches, posts and projects.</p>
        : people === null ? <div className="center"><div className="spin" /></div>
        : none ? <div className="card empty"><h3>No results for “{term}”</h3><p>Try a shorter word, or a niche like “saas” or “design”.</p></div>
        : (
          <div className="stack" style={{ gap: 28 }}>
            {!!people.length && <section>
              <h2 className="h3">Members <span className="muted">{people.length}</span></h2>
              <ul className="hits">
                {people.map((p) => (
                  <li key={p.id}><Link to={`/app/u/${p.username}`} className="row" style={{ gap: 12 }}>
                    <Avatar p={p} size={44} />
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <b>{displayName(p)} <OgBadge n={p.member_number} /></b>
                      <small className="muted">{[p.headline, p.location].filter(Boolean).join(' · ') || '@' + p.username}</small>
                    </span>
                  </Link></li>
                ))}
              </ul>
            </section>}
            {!!projects.length && <section><h2 className="h3">Projects <span className="muted">{projects.length}</span></h2><PostHits list={projects} /></section>}
            {!!other.length && <section><h2 className="h3">Posts <span className="muted">{other.length}</span></h2><PostHits list={other} /></section>}
          </div>
        )}
    </div>
  )
}
