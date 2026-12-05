import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { Logo } from '../components/Logo'
import { LEGAL } from '../lib/legal'
import { useTitle } from '../lib/util'

export type LegalDoc = 'terms' | 'privacy' | 'guidelines'

const B = LEGAL.brand

function Contact() {
  return LEGAL.contactEmail
    ? <a href={`mailto:${LEGAL.contactEmail}`}>{LEGAL.contactEmail}</a>
    : <>our support email <mark className="todo">(address coming soon)</mark>. Until then, members can message an admin inside {B}</>
}

function Doc({ title, intro, children }: { title: string; intro: ReactNode; children: ReactNode }) {
  useTitle(`${title} · ${LEGAL.fullName}`)
  return (
    <div className="legal-page">
      <div className="legal-nav">
        <Link to="/" aria-label={`${B} home`}><Logo /></Link>
        <nav aria-label="Legal">
          <Link to="/terms">Terms</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/guidelines">Guidelines</Link>
        </nav>
      </div>
      <main className="legal">
        <span className="mono">Effective {LEGAL.effective}</span>
        <h1>{title}</h1>
        <p className="legal-intro">{intro}</p>
        {children}
        <hr />
        <p className="muted">Questions about this page? Contact us at <Contact />.</p>
      </main>
    </div>
  )
}

function Terms() {
  return (
    <Doc title="Terms of Service" intro={<>These terms are the agreement between you and {LEGAL.fullName} (“{B}”, “we”) for using the {B} website and app. By creating an account you agree to them, together with our <Link to="/privacy">Privacy Policy</Link> and <Link to="/guidelines">Community Guidelines</Link>.</>}>
      <h2>1. Who can use {B}</h2>
      <p>You must be at least {LEGAL.minAge} years old. If you are under the age of legal adulthood where you live, you confirm that a parent or guardian has agreed to these terms for you. You must give accurate information, use your real identity, and keep only one account.</p>

      <h2>2. Applying and membership</h2>
      <p>{B} is a private, invite-only community. Creating an account is an application: a person reviews it, and we may accept or decline any application at our discretion, without having to give a reason. We may also remove members who break these terms or our guidelines.</p>
      <p>Accepted members receive a permanent member number. The first 100 join the “Founder's Circle” and receive its badge. Badges and numbers are recognition only: they have no monetary value and cannot be sold or transferred.</p>

      <h2>3. Your account</h2>
      <p>Keep your password safe and don't share your account. You're responsible for what happens under your account. Tell us straight away if you think someone else has accessed it.</p>

      <h2>4. Your content</h2>
      <p>You own what you post: posts, reels, videos, projects, comments, messages, photos and profile details. By posting it, you give {B} a worldwide, non-exclusive, royalty-free licence to store, display and share it with the people you share it with, only to run and improve {B}. This licence ends when you delete the content or your account, except for copies other members already received (for example, messages you sent them) and short-lived backups.</p>
      <p>You confirm that you have the rights to everything you post, and that it doesn't break the law or anyone else's rights. Don't post confidential information you aren't allowed to share.</p>

      <h2>5. Private messages</h2>
      <p>Direct messages and group chats are visible only to the people in them; this is enforced by our database. We don't read private messages, except where needed to investigate a report, keep {B} safe and secure, or comply with the law.</p>

      <h2>6. What's not allowed</h2>
      <p>Follow our <Link to="/guidelines">Community Guidelines</Link>. In particular, don't harass people, spam, run scams, impersonate anyone, scrape or copy member data, try to break or overload {B}, get around access controls, or use {B} for anything illegal.</p>

      <h2>7. Introductions and deals between members</h2>
      <p>{B} helps builders meet. Any collaboration, investment, job, sale or other deal between members is between those members. We aren't a party to it, don't vet it, and aren't responsible for it. Use your own judgement and do your own checks.</p>

      <h2>8. Ending your membership</h2>
      <p>You can delete your account at any time in Settings. We may suspend or remove your account, or remove content, if you break these terms or our guidelines, if the law requires it, or to protect members or {B}.</p>

      <h2>9. Changes to {B} and these terms</h2>
      <p>{B} is free while it's in beta, and it will keep changing: we may add, change or remove features. If we make important changes to these terms, we'll tell members in the app before they take effect. If you keep using {B} after that, the new terms apply.</p>

      <h2>10. No warranties</h2>
      <p>{B} is provided “as is” and “as available”. We work to keep it running and secure, but we can't promise it will always be available, error-free, or that content posted by members is accurate.</p>

      <h2>11. Limitation of liability</h2>
      <p>To the fullest extent the law allows, {B} isn't liable for indirect or consequential losses, lost profits, lost data, or for what members say or do. Nothing in these terms limits liability that can't be limited by law.</p>

      <h2>12. Law and disputes</h2>
      <p>These terms are governed by the laws of {LEGAL.country}. Disputes will be handled by {LEGAL.courts}, unless the law where you live gives you the right to bring a claim there. We'd always rather sort things out directly first, so please contact us.</p>
    </Doc>
  )
}

function Privacy() {
  return (
    <Doc title="Privacy Policy" intro={<>This policy explains what personal information {B} collects, why, who can see it, and the choices you have. We keep it simple: we collect what's needed to run a private community, we don't sell your data, and we don't use ads or tracking.</>}>
      <h2>1. Who we are</h2>
      <p>{LEGAL.fullName} (“{B}”, “we”), at {LEGAL.site}, is a private community for founders, AI builders and creators, operated from {LEGAL.country}. We are responsible (the “controller”) for the personal information described here. Contact us at <Contact />.</p>

      <h2>2. What we collect</h2>
      <ul>
        <li><b>Account details:</b> your email address and password. Passwords are stored by our authentication provider as a one-way hash; we never see them. If you sign in with LinkedIn, we receive your name, email and profile photo from LinkedIn.</li>
        <li><b>Profile and application:</b> name, username, photo, cover image, headline, what you're building, your dream, about, niches and skills, location, LinkedIn and website links, and your answer to “Why do you want to join?”. Also your membership status, member number and badges.</li>
        <li><b>What you share:</b> posts, reels, videos, projects, links, photos and videos you upload, comments, likes, and connections.</li>
        <li><b>Messages:</b> the direct messages and group chats you send, any attachments, and when you last read a conversation.</li>
        <li><b>Reports:</b> if you report a post, comment or member, we keep your report, the reason you gave, and a copy of the reported content so admins can review it. The person you report isn't told who reported them.</li>
        <li><b>Online status:</b> while you have {B} open, your member ID is shared live with other signed-in members so they can see you're online. We don't keep a history of when you were online.</li>
        <li><b>Technical data:</b> like any website, our hosting and database providers record IP addresses, browser type and request times in security logs. Your browser stores your login session and app files locally on your device.</li>
      </ul>
      <p>We don't use advertising, analytics or tracking cookies, and we don't buy data about you from anyone.</p>

      <h2>3. Why we use it</h2>
      <ul>
        <li><b>To run {B} for you</b> (our agreement with you): your account, review of your application, your profile, the feed, messaging, connections and the Live globe.</li>
        <li><b>To keep {B} safe</b> (our legitimate interest): preventing spam and abuse, enforcing our terms, and securing the service.</li>
        <li><b>With your consent:</b> optional details like your location, links and LinkedIn sign-in. You can remove these at any time.</li>
        <li><b>To meet legal obligations</b>, where the law requires it.</li>
      </ul>

      <h2>4. Who can see your information</h2>
      <ul>
        <li><b>Approved members</b> can see your profile, posts, comments, likes and the city-level location you entered (shown as a dot on the Live globe). {B} is not public: none of this is visible to logged-out visitors or search engines.</li>
        <li><b>Your application</b> is seen only by {B} admins until you're accepted.</li>
        <li><b>Private messages</b> are visible only to the people in that conversation.</li>
        <li><b>Photos and videos you upload</b> are stored at long, hard-to-guess web addresses so they load quickly. Anyone who has the exact link can open the file, so only upload media you're comfortable with someone seeing if a link is passed on.</li>
        <li><b>{B} admins</b> can review applications, remove content and manage members.</li>
      </ul>

      <h2>5. Service providers</h2>
      <p>We use a small number of providers to run {B}. They process data on our behalf and only to provide their service:</p>
      <ul>
        <li><b>Supabase</b>: database, sign-in, file storage, real-time features and account emails. Data is stored in {LEGAL.dataRegion}.</li>
        <li><b>GitHub Pages</b>: hosts the website files. It receives your IP address when you load the site.</li>
        <li><b>LinkedIn</b>: only if you choose to sign in with LinkedIn.</li>
      </ul>
      <p>Some of these providers may process data outside your country, including in the United States. Where that happens, they protect it with standard safeguards such as the EU Standard Contractual Clauses.</p>
      <p>We don't sell or rent your personal information. We share it only as described here, or if the law requires it.</p>

      <h2>6. How long we keep it</h2>
      <p>We keep your information while you have an account. When you delete your account, we permanently delete your profile, posts, comments, likes, connections, the messages you sent, and the files you uploaded. Copies may remain in short-lived backups and security logs for a limited time before they're overwritten. If your application is declined, you can ask us to delete it at any time.</p>

      <h2>7. Your rights and choices</h2>
      <ul>
        <li><b>See and download your data:</b> in Settings, choose <i>Download my data</i>.</li>
        <li><b>Correct it:</b> edit your profile in Settings at any time.</li>
        <li><b>Delete it:</b> in Settings, choose <i>Delete my account</i>. This is immediate and can't be undone.</li>
        <li><b>Object or restrict:</b> contact us if you disagree with how we use your information.</li>
      </ul>
      <p>These rights come from laws including {LEGAL.country}'s Personal Data Protection Law (Law No. 151 of 2020) and, for people in the EU and UK, the GDPR. You can also complain to your data protection authority. In {LEGAL.country}, that's the Personal Data Protection Center.</p>

      <h2>8. Security</h2>
      <p>Your connection to {B} is encrypted (HTTPS). Database rules decide who can see each piece of data, so members can only access what they're allowed to see. No system is perfectly secure, so use a strong, unique password.</p>

      <h2>9. Age</h2>
      <p>{B} is for people aged {LEGAL.minAge} and over. We don't knowingly collect information from anyone younger. If you believe a younger person has joined, contact us and we'll remove the account.</p>

      <h2>10. Changes</h2>
      <p>If we change this policy in an important way, we'll tell members in the app before the change takes effect. The date at the top shows when it last changed.</p>
    </Doc>
  )
}

function Guidelines() {
  return (
    <Doc title="Community Guidelines" intro={<>{B} works because everyone here is serious about building. These guidelines keep it useful, safe and worth showing up to. Breaking them can get content removed or a membership ended.</>}>
      <h2>Do</h2>
      <ul>
        <li><b>Be real.</b> Use your own name and photo, and be honest about what you've built and where you are.</li>
        <li><b>Build in public.</b> Share progress, launches, numbers, lessons and failures. Specifics help everyone.</li>
        <li><b>Give before you ask.</b> Answer questions, give feedback, make introductions.</li>
        <li><b>Disagree well.</b> Challenge ideas, not people.</li>
        <li><b>Respect privacy.</b> What's said in private messages and groups stays there unless everyone agrees to share it.</li>
      </ul>

      <h2>Don't</h2>
      <ul>
        <li><b>Harass, bully or threaten</b> anyone, or attack people for who they are, including race, religion, gender, sexuality, disability or nationality.</li>
        <li><b>Spam.</b> That means no mass DMs, copy-paste pitches, or unsolicited sales messages to people you haven't connected with.</li>
        <li><b>Scam or mislead.</b> That includes get-rich-quick schemes, MLM, fake traction, “guaranteed returns”, or impersonating anyone.</li>
        <li><b>Post anything illegal,</b> sexual or graphic, or content you don't have the rights to.</li>
        <li><b>Share other people's personal information</b> or screenshots of private conversations without their permission.</li>
        <li><b>Scrape, copy or export</b> member data, or use bots and automation to interact.</li>
      </ul>

      <h2>AI-made content</h2>
      <p>AI tools are welcome. Many of us build them. Just don't pass off AI-generated work, testimonials or results as something they aren't.</p>

      <h2>Reporting</h2>
      <p>If something or someone breaks these guidelines, use the <b>flag</b> button on the post, comment or profile. Reports are private: the person won't know who reported them. You can also contact us at <Contact />. We review every report. Depending on what happened, we may remove content, warn, suspend or remove a member.</p>
    </Doc>
  )
}

export default function Legal({ doc }: { doc: LegalDoc }) {
  return doc === 'terms' ? <Terms /> : doc === 'privacy' ? <Privacy /> : <Guidelines />
}
