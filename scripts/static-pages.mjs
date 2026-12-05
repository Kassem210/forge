// After `vite build`: give every public page its own HTML file (so it returns HTTP 200 with the right
// title and description instead of GitHub Pages' 404 fallback), and write sitemap.xml and robots.txt.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'

const SITE = (process.env.SITE_URL || 'https://kassem210.github.io/forge/').replace(/\/?$/, '/')
const dist = new URL('../dist/', import.meta.url)
const base = readFileSync(new URL('index.html', dist), 'utf8')

const PAGES = [
  { path: '', index: true, priority: '1.0' },
  { path: 'terms', title: 'Terms of Service · Forgd Society', desc: 'The terms for using Forgd Society, the private network for founders and AI builders.', index: true, priority: '0.3' },
  { path: 'privacy', title: 'Privacy Policy · Forgd Society', desc: 'What Forgd Society collects, why, who can see it, and the choices you have.', index: true, priority: '0.3' },
  { path: 'guidelines', title: 'Community Guidelines · Forgd Society', desc: 'How members keep Forgd Society useful, safe and worth showing up to.', index: true, priority: '0.4' },
  { path: 'signup', title: 'Apply to join · Forgd Society', desc: 'Apply to Forgd Society. Every application is read by a person, and the first 100 members join the Founder\'s Circle.', index: true, priority: '0.8' },
  { path: 'login', title: 'Log in · Forgd Society', desc: 'Log in to Forgd Society.', index: false },
  { path: 'app', title: 'Forgd Society', index: false },
]

const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
function page({ path, title, desc, index }) {
  let html = base
  const url = SITE + (path ? path : '')
  if (title) {
    html = html.replace(/<title>[^<]*<\/title>/, `<title>${esc(title)}</title>`)
      .replace(/(<meta property="og:title" content=")[^"]*/, `$1${esc(title)}`)
      .replace(/(<meta name="twitter:title" content=")[^"]*/, `$1${esc(title)}`)
  }
  if (desc) {
    html = html.replace(/(<meta name="description" content=")[^"]*/, `$1${esc(desc)}`)
      .replace(/(<meta property="og:description" content=")[^"]*/, `$1${esc(desc)}`)
      .replace(/(<meta name="twitter:description" content=")[^"]*/, `$1${esc(desc)}`)
  }
  html = html.replace(/(<link rel="canonical" href=")[^"]*/, `$1${url}`).replace(/(<meta property="og:url" content=")[^"]*/, `$1${url}`)
  if (!index) html = html.replace('<head>', '<head>\n    <meta name="robots" content="noindex" />')
  return html
}

for (const p of PAGES) {
  if (!p.path) continue
  mkdirSync(new URL(p.path + '/', dist), { recursive: true })
  writeFileSync(new URL(p.path + '/index.html', dist), page(p))
}
// Any other deep link (e.g. /app/u/name) falls back to the app, which handles the route.
writeFileSync(new URL('404.html', dist), page({ path: '', index: false }))

const today = new Date().toISOString().slice(0, 10)
writeFileSync(new URL('sitemap.xml', dist), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${PAGES.filter((p) => p.index).map((p) => `  <url><loc>${SITE}${p.path}</loc><lastmod>${today}</lastmod><priority>${p.priority}</priority></url>`).join('\n')}
</urlset>
`)
const prefix = new URL(SITE).pathname
writeFileSync(new URL('robots.txt', dist), `User-agent: *
Allow: ${prefix}
Disallow: ${prefix}app
Disallow: ${prefix}onboarding
Disallow: ${prefix}pending
Disallow: ${prefix}reset

Sitemap: ${SITE}sitemap.xml
`)
console.log(`static pages: ${PAGES.length - 1} + 404, sitemap and robots for ${SITE}`)
