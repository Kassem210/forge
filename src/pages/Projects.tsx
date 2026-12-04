import { useState } from 'react'
import { Plus } from 'lucide-react'
import { Composer } from '../components/Composer'
import { PostList } from '../components/PostList'
import { usePosts } from '../lib/posts'

export default function Projects() {
  const feed = usePosts({ kinds: ['project'], live: true })
  const [open, setOpen] = useState(false)
  return (
    <div className="page">
      <div className="page-head">
        <div><h1>Projects</h1><p>What members are shipping. Find a co-founder, a first customer, or give feedback.</p></div>
        <span className="spacer" />
        <button className="btn btn-tan" onClick={() => setOpen(!open)}><Plus size={18} />Share a project</button>
      </div>
      <div className="stack">
        {open && <Composer initialKind="project" onPosted={(p, a) => { feed.prepend(p, a); setOpen(false) }} />}
        <PostList feed={feed} empty="No projects yet. Share what you're building." />
      </div>
    </div>
  )
}
