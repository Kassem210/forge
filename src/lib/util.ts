import { useEffect } from 'react'
import { supabase } from './supabase'
import type { Profile } from './types'

export const displayName = (p?: { full_name?: string | null; username?: string | null } | null) =>
  p?.full_name || (p?.username ? '@' + p.username : 'Member')

export function timeAgo(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000
  if (s < 60) return 'just now'
  if (s < 3600) return Math.floor(s / 60) + 'm'
  if (s < 86400) return Math.floor(s / 3600) + 'h'
  if (s < 604800) return Math.floor(s / 86400) + 'd'
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

export const safeUrl = (u?: string | null) => (u && /^https:\/\//i.test(u) ? u : null)

export const normalizeUrl = (u: string) => {
  const t = u.trim()
  if (!t) return null
  return /^https?:\/\//i.test(t) ? t.replace(/^http:/i, 'https:') : 'https://' + t
}

export function errMsg(e: unknown) {
  if (e && typeof e === 'object' && 'message' in e) return String((e as { message: unknown }).message)
  return 'Something went wrong. Please try again.'
}

export const MAX_IMAGE = 5 * 1024 * 1024
export const MAX_VIDEO = 50 * 1024 * 1024

export async function uploadFile(bucket: 'avatars' | 'media', userId: string, file: File) {
  const isVideo = file.type.startsWith('video/')
  const limit = bucket === 'avatars' ? MAX_IMAGE : isVideo ? MAX_VIDEO : MAX_IMAGE * 2
  if (file.size > limit) throw new Error(`That file is too large (max ${Math.round(limit / 1048576)} MB).`)
  const ext = (file.name.split('.').pop() || (isVideo ? 'mp4' : 'jpg')).toLowerCase().replace(/[^a-z0-9]/g, '')
  const path = `${userId}/${crypto.randomUUID()}.${ext}`
  const { error } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type, cacheControl: '31536000' })
  if (error) throw error
  return { url: supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl, type: (isVideo ? 'video' : 'image') as 'video' | 'image' }
}

// Small cache so feeds don't refetch the same authors.
const cache = new Map<string, Profile>()
export async function getProfiles(ids: string[]) {
  const need = [...new Set(ids)].filter((i) => i && !cache.has(i))
  if (need.length) {
    const { data } = await supabase.from('profiles').select('*').in('id', need)
    data?.forEach((p) => cache.set(p.id, p as Profile))
  }
  const out: Record<string, Profile> = {}
  ids.forEach((i) => { const p = cache.get(i); if (p) out[i] = p })
  return out
}
export const primeProfile = (p: Profile) => cache.set(p.id, p)

/** Sets the browser tab title while a page is shown. */
export function useTitle(title: string) {
  useEffect(() => { const prev = document.title; document.title = title; return () => { document.title = prev } }, [title])
}
