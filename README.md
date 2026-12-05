# Forgd

The private network for founders, AI builders and people who would trade comfort for the dream.

- **Landing page** with applications
- **Accounts**: email + password, password reset, and Sign in with LinkedIn
- **Private community**: every new member applies and is approved by an admin
- **Feed** with posts, images, videos, reels and project showcases; likes ("Fire up") and comments
- **Reels**: full-screen vertical video feed
- **Members directory** with search and niche filters, in-app connections, and one-tap LinkedIn
- **Profiles**: headline, what you're building, the dream, tags, links
- **Private messages and group chats**, live in real time, with photos and videos
- **Admin**: approve, decline or remove members; make admins

Built with React + Vite (frontend, hosted on GitHub Pages) and Supabase (auth, Postgres, storage, realtime).
Privacy is enforced in the database with row-level security: only approved members can read the community,
and only the people in a chat can read its messages.

---

## Setup (about 15 minutes)

### 1. Create the Supabase project
1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New query**, paste all of [`supabase/schema.sql`](supabase/schema.sql), and press **Run**.
   This creates the tables, security rules, storage buckets and realtime.
3. Open **Project Settings → API** and copy the **Project URL** and the **anon public** key.

### 2. Configure GitHub
1. In the repo: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
2. Put your Project URL and publishable (anon) key in [`.env.production`](.env.production).
   (Both are public by design; security comes from the database rules.)
3. Push to `main` (or run the **Deploy to GitHub Pages** workflow). The site appears at
   `https://<your-user>.github.io/<repo>/`.

### 3. Tell Supabase where the site lives
**Authentication → URL Configuration**:
- **Site URL**: `https://<your-user>.github.io/<repo>/`
- **Redirect URLs**: add `https://<your-user>.github.io/<repo>/**`
  (and `http://localhost:5173/**` for local development)

### 4. Become the admin
The **first account that signs up** becomes the admin and is approved automatically. Sign up, fill in your
profile, and you'll see **Applications** in the sidebar, where you approve everyone else.

### 5. (Optional) Sign in with LinkedIn
1. Create an app at [linkedin.com/developers](https://www.linkedin.com/developers/apps) and add the product
   **Sign In with LinkedIn using OpenID Connect**.
2. In the LinkedIn app's **Auth** tab, add the redirect URL
   `https://<your-project>.supabase.co/auth/v1/callback`.
3. In Supabase: **Authentication → Sign In / Providers → LinkedIn (OIDC)**, enable it and paste the
   LinkedIn Client ID and Client Secret.

### 6. (Optional) Emails
Supabase's built-in email sender is rate-limited and meant for testing. Before launch, add your own SMTP
(e.g. Resend or Postmark) under **Authentication → Emails → SMTP Settings**. While testing you can also turn
off **Confirm email** under **Authentication → Sign In / Providers → Email**.

---

## Domain: forgdsociety.com
The live site is **https://forgdsociety.com** (domain bought from Orange Egypt, like touchlineteam.com).

1. **Orange DNS**: four `A` records for `@` → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`,
   `185.199.111.153`, and a `CNAME` for `www` → `kassem210.github.io`. Remove any parking records.
2. **GitHub**: the deploy builds for `forgdsociety.com` by default (override with a repo variable `CUSTOM_DOMAIN`; the build serves from `/` and writes
   a `CNAME` file), re-run the deploy workflow, then **Settings → Pages → Custom domain** = `forgdsociety.com`
   and tick **Enforce HTTPS**.
3. **Supabase → Authentication → URL Configuration**: Site URL `https://forgdsociety.com`,
   Redirect URLs `https://forgdsociety.com/**`.

## Features that need a switch
- **LinkedIn sign-in** is hidden until the LinkedIn (OIDC) provider is set up in Supabase → Authentication → Providers.
  Then set `linkedinLogin: true` in `src/lib/features.ts`.

## Spam limits
The database caps how fast one account can act: 20 posts an hour, 60 comments an hour, 40 messages a minute,
300 likes an hour, 60 connection requests a day and 30 reports a day. Change them in the `rate_limit` triggers in
`supabase/schema.sql`.

## Local development
```bash
cp .env.example .env.local   # fill in your Supabase URL and anon key
npm install
npm run dev
```

## Limits to know (Supabase free tier)
- 500 MB database, 1 GB file storage, 50 MB per uploaded file (videos are capped at 50 MB in the app).
- Projects on the free tier pause after a week without activity; upgrade to Pro ($25/month) when you launch.
