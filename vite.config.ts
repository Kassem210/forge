import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// BASE_PATH is "/<repo>/" on GitHub Pages project sites and "/" on a custom domain.
// SITE_URL is the full public address, used for link previews (WhatsApp, X, LinkedIn need absolute URLs).
const SITE_URL = (process.env.SITE_URL || 'https://kassem210.github.io/forge/').replace(/\/?$/, '/')

export default defineConfig({
  base: process.env.BASE_PATH || '/',
  plugins: [
    react(),
    { name: 'site-url', transformIndexHtml: (html) => html.replaceAll('%SITE_URL%', SITE_URL) },
  ],
})
