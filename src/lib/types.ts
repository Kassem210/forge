export type Profile = {
  id: string
  username: string | null
  full_name: string | null
  headline: string | null
  bio: string | null
  building: string | null
  dream: string | null
  location: string | null
  linkedin_url: string | null
  website: string | null
  avatar_url: string | null
  cover_url: string | null
  member_number: number | null
  invited_by: string | null
  tags: string[]
  application: string | null
  status: 'pending' | 'member' | 'rejected'
  is_admin: boolean
  onboarded: boolean
  created_at: string
}

export type PostKind = 'post' | 'reel' | 'video' | 'project'

export type Post = {
  id: string
  author_id: string
  kind: PostKind
  body: string | null
  title: string | null
  stage: string | null
  link: string | null
  media_url: string | null
  media_type: 'image' | 'video' | null
  created_at: string
  like_count: number
  comment_count: number
  liked: boolean
}

export type Comment = { id: string; post_id: string; author_id: string; body: string; created_at: string }

export type MiniProfile = Pick<Profile, 'id' | 'full_name' | 'username' | 'avatar_url' | 'headline'> & { member_number?: number | null }

export type Conversation = {
  id: string
  is_group: boolean
  name: string | null
  last_message_at: string
  last_body: string | null
  last_sender: string | null
  unread: number
  members: MiniProfile[]
}

export type Message = {
  id: string
  conversation_id: string
  sender_id: string
  body: string | null
  media_url: string | null
  media_type: 'image' | 'video' | null
  created_at: string
}

export const STAGES = ['Idea', 'Building', 'Launched', 'Revenue', 'Raising'] as const
