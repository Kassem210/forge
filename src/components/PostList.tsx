import { PostCard } from './PostCard'
import type { usePosts } from '../lib/posts'

export function PostList({ feed, empty }: { feed: ReturnType<typeof usePosts>; empty: string }) {
  const { posts, authors, loading, hasMore, loadMore, patch, remove, error } = feed
  if (loading) return <div className="center" style={{ minHeight: 200 }}><div className="spin" /></div>
  if (error) return <div className="card empty"><h2 className="h3">Couldn't load posts</h2><p>{error}</p></div>
  if (!posts.length) return <div className="card empty"><h2 className="h3">Nothing here yet</h2><p>{empty}</p></div>
  return (
    <>
      {posts.map((p) => <PostCard key={p.id} post={p} author={authors[p.author_id]} onPatch={(x) => patch(p.id, x)} onRemove={() => remove(p.id)} />)}
      {hasMore && <button className="btn btn-line" onClick={loadMore} style={{ alignSelf: 'center' }}>Load more</button>}
    </>
  )
}
