import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import { PostCard } from '../components/PostCard'
import { supabase } from '../lib/supabase'
import type { Post, Profile } from '../lib/types'
import { getProfiles } from '../lib/util'

export default function PostPage() {
  const { id } = useParams()
  const [post, setPost] = useState<Post | null | undefined>(undefined)
  const [author, setAuthor] = useState<Profile | undefined>()
  useEffect(() => {
    setPost(undefined)
    supabase.from('post_feed').select('*').eq('id', id || '').maybeSingle().then(async ({ data }) => {
      if (data) setAuthor((await getProfiles([(data as Post).author_id]))[(data as Post).author_id])
      setPost((data as Post) || null)
    })
  }, [id])
  return (
    <div className="page">
      <Link to="/app/feed" className="btn btn-ghost btn-sm" style={{ marginBottom: 14 }}><ArrowLeft size={16} />Feed</Link>
      {post === undefined ? <div className="center"><div className="spin" /></div>
        : post === null ? <div className="card empty"><h3>This post is gone</h3><p>It may have been deleted.</p></div>
        : <PostCard post={post} author={author} openComments onPatch={(p) => setPost({ ...post, ...p })} onRemove={() => setPost(null)} />}
    </div>
  )
}
