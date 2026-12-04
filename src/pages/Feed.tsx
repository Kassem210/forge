import { useState } from 'react'
import { ArrowUp } from 'lucide-react'
import { Composer } from '../components/Composer'
import { PostList } from '../components/PostList'
import { usePosts } from '../lib/posts'
import type { PostKind } from '../lib/types'
import { useAuth } from '../lib/auth'
import { GetStarted } from '../components/GetStarted'

const FILTERS: { label: string; kinds?: PostKind[] }[] = [
  { label: 'Everything' }, { label: 'Posts', kinds: ['post'] }, { label: 'Videos', kinds: ['video', 'reel'] }, { label: 'Projects', kinds: ['project'] },
]

export default function Feed() {
  const { profile } = useAuth()
  const [f, setF] = useState(0)
  const [postedN, setPostedN] = useState(0)
  const feed = usePosts({ kinds: FILTERS[f].kinds, live: true })
  return (
    <div className="page">
      <div className="page-head">
        <div><h1>Good to see you, {profile?.full_name?.split(' ')[0] || 'builder'}.</h1><p>What the community is building, shipping and learning right now.</p></div>
      </div>
      <div className="stack">
        <GetStarted postsKey={postedN} />
        <Composer onPosted={(p, a) => { setPostedN((n) => n + 1); if (!FILTERS[f].kinds || FILTERS[f].kinds!.includes(p.kind)) feed.prepend(p, a) }} />
        <div className="tabs">{FILTERS.map((x, i) => <button key={x.label} className={i === f ? 'on' : ''} onClick={() => setF(i)}>{x.label}</button>)}</div>
        {feed.fresh > 0 && <button className="btn btn-tan btn-sm" style={{ alignSelf: 'center' }} onClick={feed.reload}><ArrowUp size={16} />{feed.fresh} new {feed.fresh === 1 ? 'post' : 'posts'}</button>}
        <PostList feed={feed} empty="Be the first to post. Share what you're building this week." />
      </div>
    </div>
  )
}
