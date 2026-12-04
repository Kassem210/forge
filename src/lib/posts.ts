import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from './supabase'
import type { Post, PostKind, Profile } from './types'
import { getProfiles } from './util'

const PAGE = 20

export function usePosts(opts: { kinds?: PostKind[]; authorId?: string; live?: boolean }) {
  const [posts, setPosts] = useState<Post[]>([])
  const [authors, setAuthors] = useState<Record<string, Profile>>({})
  const [loading, setLoading] = useState(true)
  const [hasMore, setHasMore] = useState(false)
  const [fresh, setFresh] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const key = JSON.stringify([opts.kinds, opts.authorId])
  const page = useRef(0)

  const fetchPage = useCallback(async (p: number) => {
    let q = supabase.from('post_feed').select('*').order('created_at', { ascending: false }).range(p * PAGE, p * PAGE + PAGE - 1)
    if (opts.kinds?.length) q = q.in('kind', opts.kinds)
    if (opts.authorId) q = q.eq('author_id', opts.authorId)
    const { data, error } = await q
    if (error) { setError(error.message); return [] }
    const rows = (data || []) as Post[]
    const a = await getProfiles(rows.map((r) => r.author_id))
    setAuthors((x) => ({ ...x, ...a }))
    setHasMore(rows.length === PAGE)
    return rows
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const reload = useCallback(async () => {
    setLoading(true); setError(null); page.current = 0; setFresh(0)
    setPosts(await fetchPage(0)); setLoading(false)
  }, [fetchPage])

  const loadMore = useCallback(async () => {
    page.current += 1
    const rows = await fetchPage(page.current)
    setPosts((x) => [...x, ...rows.filter((r) => !x.some((y) => y.id === r.id))])
  }, [fetchPage])

  useEffect(() => { reload() }, [reload])

  useEffect(() => {
    if (!opts.live) return
    const ch = supabase.channel('posts-' + key + Math.random())
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'posts' }, (p) => {
        const row = p.new as Post
        if (opts.kinds?.length && !opts.kinds.includes(row.kind)) return
        setFresh((n) => n + 1)
      })
      .subscribe()
    return () => { supabase.removeChannel(ch) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, opts.live])

  const patch = useCallback((id: string, p: Partial<Post>) => setPosts((x) => x.map((r) => (r.id === id ? { ...r, ...p } : r))), [])
  const remove = useCallback((id: string) => setPosts((x) => x.filter((r) => r.id !== id)), [])
  const prepend = useCallback((post: Post, author: Profile) => { setAuthors((a) => ({ ...a, [author.id]: author })); setPosts((x) => [post, ...x]) }, [])

  return { posts, authors, loading, hasMore, fresh, error, reload, loadMore, patch, remove, prepend }
}

export async function toggleLike(post: Post, userId: string) {
  if (post.liked) return supabase.from('likes').delete().eq('post_id', post.id).eq('user_id', userId)
  return supabase.from('likes').insert({ post_id: post.id, user_id: userId })
}
