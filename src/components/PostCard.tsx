import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ExternalLink, Flame, MessageCircle, Send, Trash2 } from 'lucide-react'
import { Avatar } from './Avatar'
import { Comments } from './Comments'
import type { Post, Profile } from '../lib/types'
import { displayName, safeUrl, timeAgo } from '../lib/util'
import { useAuth } from '../lib/auth'
import { toggleLike } from '../lib/posts'
import { supabase } from '../lib/supabase'
import { useToast } from '../lib/toast'
import { OgBadge } from './OgBadge'
import { ReportButton } from './Report'

export function PostCard({ post, author, onPatch, onRemove, openComments = false }: { post: Post; author?: Profile; onPatch: (p: Partial<Post>) => void; onRemove: () => void; openComments?: boolean }) {
  const { profile } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const [open, setOpen] = useState(openComments)
  const mine = post.author_id === profile?.id
  const link = safeUrl(post.link)

  async function like() {
    if (!profile) return
    onPatch({ liked: !post.liked, like_count: post.like_count + (post.liked ? -1 : 1) })
    const { error } = await toggleLike(post, profile.id)
    if (error) { onPatch({ liked: post.liked, like_count: post.like_count }); toast('Could not save that.') }
  }
  async function del() {
    if (!window.confirm('Delete this post? This cannot be undone.')) return
    const { error } = await supabase.from('posts').delete().eq('id', post.id)
    if (error) toast('Could not delete.'); else onRemove()
  }
  async function message() {
    const { data, error } = await supabase.rpc('get_or_create_dm', { other: post.author_id })
    if (error) toast(error.message); else nav(`/app/messages/${data}`)
  }

  return (
    <article className={'card post' + (post.kind === 'project' ? ' project-card' : '')}>
      <div className="post-head">
        <Link to={`/app/u/${author?.username}`}><Avatar p={author} size={44} /></Link>
        <div className="who" style={{ flex: 1 }}>
          <div className="who-name"><Link to={`/app/u/${author?.username}`}><b>{displayName(author)}</b></Link><OgBadge n={author?.member_number} /></div>
          <small>{author?.headline ? author.headline + ' · ' : ''}{timeAgo(post.created_at)}</small>
        </div>
        {post.kind === 'project' && <span className="tag tag-tan">{post.stage || 'Project'}</span>}
        {post.kind === 'video' && <span className="tag tag-blue">Video</span>}
        {post.kind === 'reel' && <span className="tag tag-blue">Reel</span>}
      </div>
      {post.kind === 'project' && post.title && <h2 className="post-title">{post.title}</h2>}
      {post.body && <p className="post-body">{post.body}</p>}
      {link && <a className="post-link" href={link} target="_blank" rel="noopener noreferrer"><ExternalLink size={15} style={{ marginRight: 6, marginTop: 3 }} />{link.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '')}</a>}
      {post.media_url && (
        <div className="post-media">
          {post.media_type === 'video'
            ? <video src={post.media_url} controls playsInline preload="metadata" />
            : <img src={post.media_url} alt="" loading="lazy" />}
        </div>
      )}
      <div className="acts">
        <button className={'act' + (post.liked ? ' on' : '')} onClick={like} aria-pressed={post.liked}><Flame size={18} fill={post.liked ? 'currentColor' : 'none'} />{post.like_count || ''} {post.liked ? 'Fired up' : 'Fire up'}</button>
        <button className="act" onClick={() => setOpen(!open)} aria-expanded={open}><MessageCircle size={18} />{post.comment_count || ''} Comment</button>
        {!mine && <button className="act" onClick={message}><Send size={17} />Message</button>}
        <span className="spacer" />
        {!mine && <ReportButton type="post" id={post.id} />}
        {(mine || profile?.is_admin) && <button className="act" onClick={del} aria-label="Delete post"><Trash2 size={17} /></button>}
      </div>
      {open && <Comments postId={post.id} onCount={(d) => onPatch({ comment_count: post.comment_count + d })} />}
    </article>
  )
}
