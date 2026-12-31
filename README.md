# Social Copilot

A full-stack social media scheduling, publishing, analytics, and automated comment-reply platform built for **AI Easy to Remember**.

Manage multiple social channels from one dashboard — create and schedule posts, upload permanent cloud media, track real engagement metrics, and set up keyword or AI-assisted auto-replies across connected platforms.

- **Live Demo:** https://serene-green-mosquito-40.hostingersite.com
- **GitHub Repository:** https://github.com/zohaib-uddin/Social-Copilot

---

## Table of Contents

1. [What Social Copilot Does](#what-social-copilot-does)
2. [Key Features](#key-features)
3. [Tech Stack & Third-Party Services](#tech-stack--third-party-services)
4. [Prerequisites](#prerequisites)
5. [Local Setup (Step-by-Step)](#local-setup-step-by-step)
6. [Environment Variables (Public vs Private)](#environment-variables-public-vs-private)
7. [OAuth Redirect & Webhook URLs](#oauth-redirect--webhook-urls)
8. [Deploying on Hostinger (Node.js + GitHub)](#deploying-on-hostinger-nodejs--github)
9. [Quick Guide for Team Testers](#quick-guide-for-team-testers)
10. [Database Tables](#database-tables)
11. [Current Limitations & Next Steps](#current-limitations--next-steps)

---

## What Social Copilot Does

Businesses and creators normally jump between Facebook, Instagram, YouTube, and TikTok just to upload the same video, check views, and answer basic comments. **Social Copilot** puts those daily tasks into one simple workspace:

- Connect social accounts securely with encrypted OAuth tokens.
- Upload a video or image once, pick target channels, and publish right away or schedule for later.
- Automatically scan incoming comments and post keyword-based or AI-generated replies.
- Keep user accounts protected with Clerk authentication and Neon PostgreSQL sync.

---

## Key Features

- **Multi-Platform Publishing & Scheduling**
  - Publish immediately or schedule posts for a future date and time (timezone-aware).
  - Horizontal scrollable **Target Platforms** selector with Left/Right controls.
  - Built-in **direct in-process publishing fallback** so posts continue publishing even if Inngest Cloud is not yet configured.
  - Support for **Facebook Pages**, **Instagram Business / Creator**, **YouTube (Shorts, Videos, Community)**, **TikTok (Sandbox / Content Posting API)**, plus **LinkedIn** and **Twitter/X** foundations.
  - Note: Personal Facebook profiles are intentionally shown as *View Only* on the Compose screen because Meta's Graph API only allows publishing to Facebook Pages.

- **Permanent Cloud Media Handling**
  - All uploaded images and videos are pushed to **Cloudinary** (chunked upload for larger video files), returning permanent HTTPS URLs that platforms like Instagram and TikTok can read reliably.
  - Temporary server upload files are cleaned up automatically after cloud transfer.
  - Automatic video cover thumbnail previews inside All Posts and Dashboard cards.

- **Auto-Comments & Smart Auto-Reply**
  - Create custom rules targeting specific keywords or welcome messages.
  - Supports rule-based replies and optional **Gemini AI** generated replies.
  - Polls comments across connected YouTube, Facebook Page, and Instagram accounts and records reply logs in PostgreSQL.

- **All Posts & Live Analytics**
  - View, edit, reschedule, retry, or delete posts from one screen.
  - Responsive Post Detail modal displaying media preview, target statuses, and platform engagement metrics.
  - Refresh real account stats (followers, views, likes, comments) directly from connected platform APIs.

- **Authentication & Security**
  - Powered by **Clerk** (email/password and Google SSO).
  - Automatic session verification and user synchronization with Neon PostgreSQL via Svix webhooks and server-side checks.
  - OAuth access/refresh tokens are encrypted using **AES-256** (`ENCRYPTION_KEY`) before being stored in the database.

---

## Tech Stack & Third-Party Services

| Category | Tool / Service | Purpose |
| :--- | :--- | :--- |
| Frontend | React 19, Vite 6, TypeScript, Tailwind CSS v4, Motion, Recharts, Lucide Icons | Dashboard UI, charts, responsive modals, post previews |
| Backend | Node.js, Express 4, Multer, esbuild | REST API, OAuth callbacks, file staging, production SPA serving |
| Database | Neon PostgreSQL + Drizzle ORM | Serverless relational database (10 tables) |
| Authentication | Clerk + Svix Webhooks | Login, signup, SSO, session security, user lifecycle sync |
| Background Jobs | Inngest v4 (+ built-in direct fallback) | Queued publishing, scheduled jobs, cron comment monitoring |
| Cloud Media | Cloudinary (primary), ImageKit (optional image fallback) | Permanent HTTPS media hosting and video thumbnails |
| AI Replies | Google Gemini API (`@google/genai`) | Optional context-aware auto-replies to comments |
| Social APIs | Meta Graph API, YouTube Data API v3, TikTok Content Posting API v2, LinkedIn, Twitter/X | OAuth linking, publishing, comments, and analytics |
| Hosting | Hostinger Node.js Web App (connected via GitHub) | Full-stack live deployment with HTTPS |

---

## Prerequisites

Install these on your computer before running locally:

- **Node.js** `20.x` or `22.x` (includes `npm`)
- **Git**
- A free **Neon PostgreSQL** account (https://console.neon.tech)
- A free **Clerk** account (https://dashboard.clerk.com)
- A free **Cloudinary** account (https://cloudinary.com)
- Optional (for testing social logins & AI replies):
  - **Google Cloud Console** (YouTube Data API v3)
  - **Meta for Developers** (Facebook Page + Instagram Business/Creator)
  - **TikTok for Developers** (Sandbox mode)
  - **Google AI Studio** (Gemini API key)
  - **Inngest Cloud** (or local Inngest Dev CLI)
  - **HTTPS Tunnel** for local OAuth callbacks (VS Code Dev Tunnels, Cloudflare Tunnel, or ngrok)

---

## Local Setup (Step-by-Step)

### 1. Clone the repository

```bash
git clone https://github.com/zohaib-uddin/Social-Copilot.git
cd Social-Copilot
```

### 2. Install dependencies

```bash
npm install
```

### 3. Create your `.env` file

Copy the template and fill in your credentials (**never commit `.env` to GitHub**):

- Windows (CMD): `copy .env.example .env`
- macOS / Linux / Git Bash: `cp .env.example .env`

Generate a 64-character hex encryption key for OAuth tokens:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Paste the result into `ENCRYPTION_KEY` in `.env`.

### 4. Push the database schema to Neon

Make sure `DATABASE_URL` is set in `.env`, then run:

```bash
npm run db:push
```

To inspect tables visually in the browser:

```bash
npm run db:studio
```

### 5. Start the application

Run the app server (serves both frontend and Express API on port `3000`):

```bash
npm run dev
```

Open `http://localhost:3000` in your browser.

### 6. Start Inngest Dev Server (optional for local background jobs)

In a second terminal:

```bash
npm run inngest
```

The Inngest local dashboard opens at `http://localhost:8288`. (If skipped, immediate publishing still works via the direct in-process fallback.)

### 7. Start an HTTPS Tunnel (required for local OAuth callbacks)

TikTok and Meta require HTTPS callback URLs. Use any one option:

- **VS Code Dev Tunnels:** Open the *Ports* tab → Forward port `3000` → Set visibility to *Public*.
- **Cloudflare Tunnel:** `cloudflared tunnel --protocol http2 --url http://localhost:3000`
- **ngrok:** `ngrok http 3000`

Update `APP_URL`, `NEXT_PUBLIC_APP_URL`, `META_OAUTH_REDIRECT_URI`, and `TIKTOK_REDIRECT_URI` in `.env` with your HTTPS URL (no trailing slash), then restart `npm run dev`.

---

## Environment Variables (Public vs Private)

Never put **Private / Secret** keys in frontend code or commit them to GitHub. Public variables are safe for browser configuration; private variables must stay strictly on the server or in Hostinger Environment Variables.

| Variable | Type | Required | Description |
| :--- | :--- | :--- | :--- |
| `NODE_ENV` | Runtime | Yes (Prod) | Set to `production` on Hostinger |
| `PORT` | Runtime | Yes | Server port (default `3000`) |
| `APP_URL` | Public URL | Yes | Live domain or tunnel URL (no trailing `/`) |
| `NEXT_PUBLIC_APP_URL` | Public | Yes | Same URL as `APP_URL` for client links |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Public | Yes | Clerk browser publishable key (`pk_test_...` / `pk_live_...`) |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | Public | Yes | `/sign-in` |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | Public | Yes | `/sign-up` |
| `DATABASE_URL` | Private | Yes | Neon PostgreSQL connection string |
| `ENCRYPTION_KEY` | Private | Yes | 64-char hex key for AES-256 OAuth token encryption |
| `CLERK_SECRET_KEY` | Private | Yes | Clerk backend secret key (`sk_test_...` / `sk_live_...`) |
| `SVIX_SECRET` | Private | Recommended | Clerk webhook signing secret (`whsec_...`) |
| `CLOUDINARY_CLOUD_NAME` | Public Config | Yes (Videos) | Cloudinary cloud identifier |
| `CLOUDINARY_API_KEY` | Private | Yes (Videos) | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Private | Yes (Videos) | Cloudinary API secret |
| `IMAGEKIT_PUBLIC_KEY` | Public | Optional | Secondary image CDN public key |
| `IMAGEKIT_PRIVATE_KEY` | Private | Optional | Secondary image CDN private key |
| `IMAGEKIT_URL_ENDPOINT` | Public URL | Optional | ImageKit endpoint URL |
| `GEMINI_API_KEY` | Private | Optional | Enables AI-generated comment auto-replies |
| `INNGEST_DEV` | Runtime | Yes | `1` for local dev, `0` for Hostinger production |
| `INNGEST_EVENT_KEY` | Private | Optional (Prod) | Inngest Cloud event key (fallback runs if unset) |
| `INNGEST_SIGNING_KEY` | Private | Optional (Prod) | Inngest Cloud signing key |
| `YOUTUBE_CLIENT_ID` | Public Config | For YouTube | Google OAuth Client ID |
| `YOUTUBE_CLIENT_SECRET` | Private | For YouTube | Google OAuth Client Secret |
| `FACEBOOK_CLIENT_ID` | Public Config | For Meta | Meta App ID (Facebook Pages + Instagram) |
| `FACEBOOK_CLIENT_SECRET` | Private | For Meta | Meta App Secret |
| `META_OAUTH_REDIRECT_URI` | Public URL | For Meta | `https://YOUR-DOMAIN/api/oauth/facebook/callback` |
| `META_API_VERSION` | Public Config | For Meta | e.g. `v27.0` |
| `META_OAUTH_SCOPES` | Public Config | For Meta | Granted Meta Graph API permissions |
| `TIKTOK_CLIENT_ID` | Public Config | For TikTok | TikTok Client Key |
| `TIKTOK_CLIENT_SECRET` | Private | For TikTok | TikTok Client Secret |
| `TIKTOK_REDIRECT_URI` | Public URL | For TikTok | `https://YOUR-DOMAIN/api/oauth/tiktok/callback` |
| `TIKTOK_API_VERSION` | Public Config | For TikTok | `v2` |
| `LINKEDIN_CLIENT_ID` | Public Config | Optional | LinkedIn OAuth Client ID |
| `LINKEDIN_CLIENT_SECRET` | Private | Optional | LinkedIn OAuth Client Secret |
| `TWITTER_CLIENT_ID` | Public Config | Optional | Twitter / X OAuth Client ID |
| `TWITTER_CLIENT_SECRET` | Private | Optional | Twitter / X OAuth Client Secret |

---

## OAuth Redirect & Webhook URLs

Replace `YOUR-DOMAIN` with your live Hostinger domain (`serene-green-mosquito-40.hostingersite.com`) or your active HTTPS tunnel:

| Integration | Callback / Endpoint URL |
| :--- | :--- |
| YouTube (Google Cloud) | `https://YOUR-DOMAIN/api/oauth/youtube/callback` |
| Facebook Page (Meta) | `https://YOUR-DOMAIN/api/oauth/facebook/callback` |
| Instagram Business (Meta) | `https://YOUR-DOMAIN/api/oauth/instagram/callback` |
| TikTok | `https://YOUR-DOMAIN/api/oauth/tiktok/callback` |
| LinkedIn | `https://YOUR-DOMAIN/api/oauth/linkedin/callback` |
| Twitter / X | `https://YOUR-DOMAIN/api/oauth/twitter/callback` |
| Clerk Webhook | `https://YOUR-DOMAIN/api/webhook/clerk` |
| Inngest Cloud Sync | `https://YOUR-DOMAIN/api/inngest` |

---

## Deploying on Hostinger (Node.js + GitHub)

1. Push your repository to GitHub (confirm `.env`, `node_modules/`, `public/uploads/`, and `dist/` are in `.gitignore`).
2. In Hostinger hPanel, create a **Node.js Web App** linked to your GitHub repo.
3. Choose Framework preset: **Express** (or **Other / Node.js / Custom** — do **not** pick static Vite/React).
4. Set:
   - **Node.js Version:** `20` or `22`
   - **Build Command:** `npm run build`
   - **Start Command:** `npm start`
   - **Entry File:** `dist/server.cjs`
5. Add all required environment variables in Hostinger's **Environment Variables** panel (keep `NODE_ENV=production` and `INNGEST_DEV=0`).
6. Deploy and verify the server status by opening:
   `https://YOUR-DOMAIN/api/health`
   This returns safe `true/false` flags for `database`, `cloudinaryConfigured`, and `inngestMode` without revealing any secrets.

An `.htaccess` file is included in the project root so refreshing client-side routes never returns a 404.

---

## Quick Guide for Team Testers

If you are testing the **live deployed app** (`https://serene-green-mosquito-40.hostingersite.com`), you **do not** need to set up Neon Database, Cloudinary, Clerk, or any API keys — those are already running on the hosted instance.

To connect your own test social accounts while our developer apps are in Sandbox / Testing mode:

1. **Facebook + Instagram (Meta):** Create a **Facebook Page** (not just a personal profile) and switch a dedicated test **Instagram account** to **Creator** or **Business**. Link the Instagram account to that Facebook Page in settings, then share the main **Facebook Profile ID** that manages the Page so you can be added as a tester in Meta Developer Mode.
2. **TikTok:** Share a dedicated test TikTok account (email/password) or coordinate a quick **QR code scan** so it can be added to the TikTok Sandbox Target Users list. Keep the test account set to *Private* during Sandbox posting.
3. **YouTube:** Share your **Gmail address** so it can be added to Google Cloud's OAuth test users list.

*(Detailed step-by-step instructions are included in `Social_Copilot_Team_Setup_and_Testing_Guide.docx`.)*

---

## Database Tables

Defined in `lib/db/schema.ts` (managed via Drizzle ORM):

- `users` — Synced Clerk user accounts
- `social_accounts` — Connected channels with encrypted OAuth tokens and stats
- `posts` — Created, drafted, scheduled, and published posts
- `post_targets` — Per-platform publish status and external post IDs
- `media_assets` — Uploaded media references
- `auto_reply_rules` & `comment_logs` — Comment monitoring and reply history
- `auto_comment_rules`, `auto_comment_logs`, `auto_comment_settings` — Automated keyword/AI reply rules and logs

---

## Current Limitations & Next Steps

- **Sandbox / Testing Mode:** Meta, Google/YouTube, and TikTok integrations currently run in Developer/Sandbox testing mode. Public launch for arbitrary end-users requires official app review and verification on each platform.
- **Pricing & Billing:** Subscription plans are currently included as a lightweight workspace tier switcher. Real payment processing (e.g., Stripe) is planned for the commercial SaaS release.
- **Planned Enhancements:** Team workspaces & role permissions, deeper analytics exports, Instagram/TikTok comment automation parity, and automated token health alerts.

---

## Security Reminder

Never share or commit `.env` files, database passwords, OAuth client secrets, or API secret keys to GitHub or public chats. If any credential is ever exposed, rotate it immediately in the provider dashboard.
