import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Flame, MessageCircle, Plus, Volume2, VolumeX } from 'lucide-react'
import { Avatar } from '../components/Avatar'
import { Comments } from '../components/Comments'
import { Composer } from '../components/Composer'
import { Modal } from '../components/Modal'
import { usePosts, toggleLike } from '../lib/posts'
import { displayName, timeAgo } from '../lib/util'
import { useAuth } from '../lib/auth'
import type { Post } from '../lib/types'
import { OgBadge } from '../components/OgBadge'

export default function Reels() {
  const { profile } = useAuth()
  const feed = usePosts({ kinds: ['reel'] })
  const [muted, setMuted] = useState(true)
  const [comments, setComments] = useState<Post | null>(null)
  const [create, setCreate] = useState(false)
  const box = useRef<HTMLDivElement>(null)

  // Play the reel that is on screen, pause the rest.
  useEffect(() => {
    const root = box.current; if (!root) return
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      const v = e.target as HTMLVideoElement
      if (e.isIntersecting) v.play().catch(() => {}); else v.pause()
    }), { root, threshold: 0.6 })
    root.querySelectorAll('video').forEach((v) => io.observe(v))
    return () => io.disconnect()
  }, [feed.posts.length])

  async function like(p: Post) {
    if (!profile) return
    feed.patch(p.id, { liked: !p.liked, like_count: p.like_count + (p.liked ? -1 : 1) })
    const { error } = await toggleLike(p, profile.id)
    if (error) feed.patch(p.id, { liked: p.liked, like_count: p.like_count })
  }

  const live = comments && feed.posts.find((p) => p.id === comments.id)
  return (
    <div className="page">
      <div className="page-head">
        <div><h1>Reels</h1><p>Short build-in-public clips. Scroll for the next one.</p></div>
        <span className="spacer" />
        <button className="btn btn-tan" onClick={() => setCreate(true)}><Plus size={18} />Post a reel</button>
      </div>
      {feed.loading ? <div className="center"><div className="spin" /></div> : !feed.posts.length ? (
        <div className="card empty"><h3>No reels yet</h3><p>Post a short vertical video of what you're building.</p></div>
      ) : (
        <div className="reels" ref={box}>
          {feed.posts.map((p) => {
            const a = feed.authors[p.author_id]
            return (
              <section className="reel" key={p.id} aria-label={`Reel by ${displayName(a)}`}>
                <video src={p.media_url || undefined} loop muted={muted} playsInline preload="metadata" onClick={(e) => { const v = e.currentTarget; if (v.paused) v.play(); else v.pause() }} />
                <button className="btn btn-icon mute" style={{ background: 'rgba(0,0,0,.45)' }} onClick={() => setMuted(!muted)} aria-label={muted ? 'Unmute' : 'Mute'}>{muted ? <VolumeX size={18} /> : <Volume2 size={18} />}</button>
                <div className="rail">
                  <button className={p.liked ? 'on' : ''} onClick={() => like(p)} aria-label="Fire up" aria-pressed={p.liked}><Flame size={22} fill={p.liked ? 'currentColor' : 'none'} /></button>
                  <small>{p.like_count}</small>
                  <button onClick={() => setComments(p)} aria-label="Comments"><MessageCircle size={22} /></button>
                  <small>{p.comment_count}</small>
                </div>
                <div className="cap">
                  <Link to={`/app/u/${a?.username}`} className="row"><Avatar p={a} size={36} /><div><b>{displayName(a)}</b> <OgBadge n={a?.member_number} /><div style={{ fontSize: 13, color: '#ccc' }}>{timeAgo(p.created_at)}</div></div></Link>
                  {p.body && <p>{p.body}</p>}
                </div>
              </section>
            )
          })}
          {feed.hasMore && <div className="center" style={{ minHeight: 120 }}><button className="btn" onClick={feed.loadMore}>Load more reels</button></div>}
        </div>
      )}
      {live && <Modal title="Comments" onClose={() => setComments(null)}><Comments postId={live.id} onCount={(d) => feed.patch(live.id, { comment_count: live.comment_count + d })} /></Modal>}
      {create && <Modal title="Post a reel" onClose={() => setCreate(false)}><Composer initialKind="reel" onPosted={(p, a) => { feed.prepend(p, a); setCreate(false) }} /></Modal>}
    </div>
  )
}
