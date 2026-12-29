# Social Copilot — Complete Setup Guide (Roman Urdu)

Yeh guide aapko **zero se** apni **nayi Gmail** ke sath **Social Copilot** ka poora setup karne mein help karegi — Neon Database, Clerk, Inngest, Cloudinary, ImageKit, YouTube, Meta (Facebook + Instagram Business), LinkedIn, TikTok Sandbox, aur Cloudflare Tunnel / HTTPS URL sab kuch step-by-step.

> **Security Warning:** Jo purani `.env` keys chat mein paste hui thin (Neon DB URL, Clerk secret, YouTube/Meta/TikTok secrets, Cloudinary/ImageKit private keys, Graph API tokens), unhein **kabhi reuse na karein**. Nayi Gmail par saari keys dobara generate/rotate karke sirf local `.env` mein rakhein.

---

## 1. Pehle Jo Errors Aa Rahe Thay — Unka Fix

### Error A: `Failed to resolve import "three" from "src/components/3d/CoffeeScene3D.tsx"`
- **Wajah:** `src/App.tsx` aur `src/index.css` mein ghalti se ek unrelated 3D Coffee demo app aa gaya tha jo `three` package mang raha tha.
- **Fix (Already Done):** `src/App.tsx` aur `src/index.css` ko asli **Social Copilot** app ke sath restore kar diya gaya hai aur unused 3D coffee files delete kar di gayi hain. Ab `localhost:3000` par seedha Social Copilot khulega.

### Error B: `injected env (0) from .env` (`npm run dev`)
- **Wajah:** Purana script `tsx --env-file=.env server.ts` tha. Node.js ka `--env-file=.env` variables ko `server.ts` start hone se pehle hi inject kar deta hai, is liye jab baad mein `dotenv.config()` chalta hai to woh `injected env (0) from .env` dikhata hai (ya phir `.env` khali / `.env.txt` hoti hai).
- **Fix:**
  1. Project root mein `.env.example` ko copy karke exact naam `.env` rakhein:
     ```cmd
     copy .env.example .env
     ```
  2. File ko VS Code mein khol kar sab nayi keys bharein (bina extra spaces ke).
  3. `package.json` update kar diya gaya hai (`tsx server.ts`), taake `dotenv` cleanly load kare aur agar `.env` temporary missing bhi ho to server crash na ho.
  4. `lib/db/index.ts` ko safe bana diya gaya hai: agar `DATABASE_URL` na ho to warning de kar app boot ho jati hai.

### Error C: `Inngest CLI binary not found. This happened because install scripts were skipped.`
- **Wajah:** Windows par `npx` cache mein Inngest ka binary postinstall script skip hone ki wajah se download nahi hua.
- **Fix (Is command se run karein):**
  ```cmd
  npm run inngest
  ```
  Ya direct CMD mein:
  ```cmd
  npx --ignore-scripts=false inngest-cli@latest dev -u http://localhost:3000/api/inngest
  ```
  Agar phir bhi error aaye to purana npx cache delete karke dubara chalayein:
  ```cmd
  rmdir /s /q "%LocalAppData%\npm-cache\_npx"
  npx --ignore-scripts=false inngest-cli@latest dev -u http://localhost:3000/api/inngest
  ```
  Inngest Dev Dashboard khulega: `http://localhost:8288`

### Error D: `npx cloudflared tunnel --url http://localhost:3000` (`context deadline exceeded`)
- **Wajah:** Aapka ISP/network/firewall `api.trycloudflare.com` (account-less Quick Tunnel) ko block ya timeout kar raha hai.
- **Fix Options (Koi bhi ek use karein):**

  **Option 1 — Cloudflare Quick Tunnel HTTP/2 flag ke sath:**
  ```cmd
  winget install --id Cloudflare.cloudflared
  cloudflared tunnel --protocol http2 --url http://localhost:3000
  ```
  *(DNS ko `1.1.1.1` ya `8.8.8.8` par set karne se bhi timeout aksar fix ho jata hai.)*

  **Option 2 — Cloudflare Named Tunnel (Free Account — BEST & Permanent HTTPS URL):**
  1. [https://dash.cloudflare.com](https://dash.cloudflare.com) par nayi Gmail se free account banayein.
  2. Agar domain hai to add karein, warna Zero Trust → **Networks** → **Tunnels** → **Create a tunnel** (`Cloudflared`) → Windows command copy karke run karein.
  3. **Public Hostname** mein apna subdomain lagayein → Service: `http://localhost:3000`.
  4. Is se URL kabhi change nahi hoga (TikTok / Meta / YouTube ke liye best hai!).

  **Option 3 — ngrok (Quick Alternative agar Cloudflare network timeout kare):**
  1. [https://dashboard.ngrok.com](https://dashboard.ngrok.com) par free account banayein → Authtoken copy karein.
  2. Run karein:
     ```cmd
     winget install Ngrok.Ngrok
     ngrok config add-authtoken YOUR_TOKEN
     ngrok http 3000
     ```
  3. Jo `https://xxxx.ngrok-free.dev` link mile usay `.env` mein paste karein.

  **Option 4 — Localtunnel (Bina account):**
  ```cmd
  npx localtunnel --port 3000
  ```

  **Option 5 — VS Code Dev Tunnels (Built-in & Reliable):**
  1. VS Code mein **Ports** tab kholein → **Forward a Port** → `3000`.
  2. Right click → **Port Visibility** → **Public**.
  3. Jo `https://xxxx.devtunnels.ms` URL mile usay use karein.

  > **CRITICAL:** Jab bhi aapko HTTPS URL mile, `.env` mein **dono** update karein (aakhir mein `/` mat lagayein):
  > ```env
  > APP_URL=https://AAPKA-TUNNEL-URL
  > NEXT_PUBLIC_APP_URL=https://AAPKA-TUNNEL-URL
  > ```
  > Aur is project mein TikTok OAuth ka purana hardcoded ngrok URL **hata diya gaya hai** (`lib/oauth/tiktok.ts` ab automatically `.env` ke `NEXT_PUBLIC_APP_URL` / `APP_URL` se callback banata hai!).

---

## 2. Step-by-Step Nayi Gmail Par Sara Setup

### Step 1: `ENCRYPTION_KEY` Generate Karein
Terminal mein yeh command run karein:
```cmd
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```
Output ko `.env` mein paste karein:
```env
ENCRYPTION_KEY=yahan_64_char_hex_paste_karein
```

---

### Step 2: Neon Database (PostgreSQL) — Tables Auto-Create Hongi!
1. [https://console.neon.tech](https://console.neon.tech) par jayein aur **nayi Gmail** se Sign Up karein.
2. **Create Project** par click karein → Name: `social-copilot` → Region nearest select karein (e.g. Singapore `ap-southeast-1`).
3. Project Dashboard par **Connect** button par click karein.
4. Connection String copy karein (format: `postgresql://neondb_owner:xxxx@ep-xxxx.neon.tech/neondb?sslmode=require`).
5. `.env` mein paste karein:
   ```env
   DATABASE_URL=postgresql://neondb_owner:xxxx@ep-xxxx.neon.tech/neondb?sslmode=require
   ```
6. Ab terminal mein Drizzle push chalayein — **saari tables (`users`, `social_accounts`, `posts`, `post_targets`, `auto_reply_rules`, `comment_logs`, `media_assets`, `auto_comment_rules`, `auto_comment_logs`, `auto_comment_settings`) khud ban jayengi!**
   ```cmd
   npx drizzle-kit push
   ```
   *(Shortcut: `npm run db:push` | Tables dekhne ke liye: `npm run db:studio`)*

> **Note:** `drizzle.config.ts` update kar diya gaya hai (`import 'dotenv/config'`) taake `npx drizzle-kit push` hamesha aapki `.env` file properly read kare.

---

### Step 3: Clerk Authentication
1. [https://dashboard.clerk.com](https://dashboard.clerk.com) par jayein aur nayi Gmail se account banayein.
2. **Create Application** → Name: `Social Copilot` → Email + Google enable karein → Create.
3. **API Keys** page par jayein (left sidebar → **Configure** → **API Keys**).
4. **Publishable Key** (`pk_test_...`) aur **Secret Key** (`sk_test_...`) copy karein.
5. `.env` mein paste karein:
   ```env
   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="pk_test_..."
   CLERK_SECRET_KEY="sk_test_..."
   NEXT_PUBLIC_CLERK_SIGN_IN_URL="/sign-in"
   NEXT_PUBLIC_CLERK_SIGN_UP_URL="/sign-up"
   ```
6. **Clerk Webhook Setup (Users automatically Neon DB mein sync karne ke liye):**
   - Left sidebar → **Configure** → **Webhooks** → **Add Endpoint**.
   - Endpoint URL: `https://AAPKA-TUNNEL-URL/api/webhook/clerk`
   - Events mein tick karein: `user.created`
   - Create karne ke baad right side par **Signing Secret** (`whsec_...`) copy karein aur `.env` mein paste karein:
     ```env
     SVIX_SECRET=whsec_...
     ```

*(Tip: Jab tak Clerk key nahi dalte, app crash nahi hogi — safe local mode mein khulegi.)*

---

### Step 4: Inngest (Background Scheduling & Auto-Reply)
**Local Development ke liye (Free, bina account ke bhi chalta hai):**
1. `.env` mein rakhein:
   ```env
   INNGEST_DEV=1
   INNGEST_EVENT_KEY=local
   INNGEST_SIGNING_KEY=
   ```
2. `npm run dev` chalane ke baad doosre terminal mein run karein:
   ```cmd
   npm run inngest
   ```
3. Browser mein [http://localhost:8288](http://localhost:8288) khol kar check karein ke app **`social-copilot`** sync ho gayi hai aur sab functions (`publish-post`, `check-scheduled-posts`, `check-new-comments`, `post-scheduled-replies`, `comment-monitor`, `process-replies`, `schedule-publish-post`) dikh rahe hain.

**Agar Inngest Cloud Account use karna ho (Optional / Production ke liye):**
1. [https://app.inngest.com](https://app.inngest.com) par nayi Gmail se account banayein.
2. **Manage** → **Event Keys** → **Create Event Key** → copy karke `INNGEST_EVENT_KEY` mein dalein.
3. **Manage** → **Signing Key** → copy karke `INNGEST_SIGNING_KEY` mein dalein.
4. Production mein `INNGEST_DEV=0` kar dein aur **Apps** → **Sync New App** mein URL dein: `https://AAPKA-TUNNEL-URL/api/inngest`.

---

### Step 5: Cloudinary (Instagram Reels / Videos Hosting)
Instagram Graph API local videos directly accept nahi karti — unko public HTTPS URL chahiye hota hai, jo Cloudinary deta hai.
1. [https://cloudinary.com/users/register_free](https://cloudinary.com/users/register_free) par nayi Gmail se free account banayein.
2. Dashboard par jayein → **Settings (Gear Icon)** → **API Keys** (ya Home Dashboard par hi dikh jata hai).
3. Yeh 3 cheezein copy karein:
   - **Cloud Name** → `CLOUDINARY_CLOUD_NAME`
   - **API Key** → `CLOUDINARY_API_KEY`
   - **API Secret** (eye icon / reveal button par click karke) → `CLOUDINARY_API_SECRET`
4. `.env` mein paste karein:
   ```env
   CLOUDINARY_CLOUD_NAME=aapka_cloud_name
   CLOUDINARY_API_KEY=123456789012345
   CLOUDINARY_API_SECRET=xxxxxxxxxxxxxxxxxxxx
   ```

---

### Step 6: ImageKit (Optional — Images CDN)
Agar ImageKit nahi dalenge to images automatically local `public/uploads` mein save ho jayengi.
1. [https://imagekit.io/registration](https://imagekit.io/registration) par account banayein.
2. Left menu → **Developer Options** → **API Keys**.
3. Copy karke `.env` mein paste karein:
   ```env
   IMAGEKIT_PUBLIC_KEY=public_...
   IMAGEKIT_PRIVATE_KEY=private_...
   IMAGEKIT_URL_ENDPOINT=https://ik.imagekit.io/aapka_id
   ```

---

### Step 7: Gemini API Key (Optional — AI Auto-Reply Comments)
1. [https://aistudio.google.com/apikey](https://aistudio.google.com/apikey) par nayi Gmail se login karein.
2. **Create API Key** → copy karein aur `.env` mein paste karein:
   ```env
   GEMINI_API_KEY=AIza...
   ```

---

### Step 8: YouTube / Google Cloud Console (OAuth Client ID & Secret)
1. [https://console.cloud.google.com](https://console.cloud.google.com) par nayi Gmail se login karein.
2. Upar **Select a Project** → **New Project** → Name: `Social Copilot` → **Create**.
3. Left menu → **APIs & Services** → **Library**.
4. Search karein **`YouTube Data API v3`** → Click → **Enable**.
5. Left menu → **APIs & Services** → **OAuth consent screen** (ya Google Auth Platform):
   - User Type: **External** → Create.
   - App Name: `Social Copilot`, Support Email: apni nayi Gmail, Developer contact email: apni nayi Gmail.
   - **Data Access / Scopes** → Add scopes:
     - `https://www.googleapis.com/auth/youtube.readonly`
     - `https://www.googleapis.com/auth/youtube.upload`
     - `https://www.googleapis.com/auth/youtube.force-ssl`
     - `openid`, `email`, `profile`
   - **Audience / Test users** → **Add Users** → apni Gmail add karein jis par YouTube channel hai! *(Agar yahan add nahi karenge to "Access blocked" error aayega.)*
6. Left menu → **APIs & Services** → **Credentials** → **+ Create Credentials** → **OAuth client ID**.
7. Application type: **Web application** → Name: `Social Copilot Web`.
8. **Authorized JavaScript origins** mein add karein:
   - `http://localhost:3000`
   - `https://AAPKA-TUNNEL-URL`
9. **Authorized redirect URIs** mein **EXACT** add karein:
   - `http://localhost:3000/api/oauth/youtube/callback`
   - `https://AAPKA-TUNNEL-URL/api/oauth/youtube/callback`
10. **Create** par click karein → **Client ID** aur **Client Secret** copy karke `.env` mein paste karein:
    ```env
    YOUTUBE_CLIENT_ID=xxxx.apps.googleusercontent.com
    YOUTUBE_CLIENT_SECRET=GOCSPX-xxxx
    ```

---

### Step 9: Meta / Facebook & Instagram Business Setup
Is project mein Facebook Page, Facebook Profile, aur Instagram Business account **ek hi Meta App** se connect hote hain.

1. [https://developers.facebook.com](https://developers.facebook.com) par jayein → **My Apps** → **Create App**.
2. Use case: **Other** → App type: **Business** → App Name: `Social Copilot` → Create.
3. App Dashboard mein **App Settings** → **Basic** par jayein:
   - **App ID** copy karein.
   - **App Secret** → **Show** → copy karein.
   - **App Domains** mein apna tunnel domain add karein (bina `https://` ke, e.g. `xxxx.trycloudflare.com`).
4. Left menu → **Add Product** → **Facebook Login for Business** (ya **Facebook Login**) → **Set up**.
5. **Facebook Login** → **Settings** → **Valid OAuth Redirect URIs** mein **EXACT** dono add karein:
   - `https://AAPKA-TUNNEL-URL/api/oauth/facebook/callback`
   - `https://AAPKA-TUNNEL-URL/api/oauth/instagram/callback`
   - *(Local testing ke liye `http://localhost:3000/api/oauth/facebook/callback` aur `http://localhost:3000/api/oauth/instagram/callback` bhi add kar dein.)*
6. **Important (Instagram Business Connect karne ke liye):**
   - Instagram account **Business** ya **Creator** hona chahiye (Personal account API par kaam nahi karta).
   - Instagram account ko apne **Facebook Page** se link hona chahiye (Facebook Page → Settings → Linked Accounts → Instagram).
   - App jab **Development Mode** mein ho to jis Facebook account se Page/IG linked hai usay **App Roles → Roles** mein Admin/Developer/Tester hona chahiye.
7. `.env` mein paste karein (long-lived 60-day token exchange server khud `/api/oauth/facebook/callback` mein karta hai!):
   ```env
   FACEBOOK_CLIENT_ID="aapka_meta_app_id"
   FACEBOOK_CLIENT_SECRET="aapka_meta_app_secret"
   META_OAUTH_REDIRECT_URI="https://AAPKA-TUNNEL-URL/api/oauth/facebook/callback"
   META_API_VERSION="v25.0"
   META_OAUTH_SCOPES="pages_manage_posts,pages_read_engagement,pages_show_list,instagram_basic,instagram_content_publish,public_profile,read_insights"
   ```
   > **Note:** Purani `.env` ke `FACEBOOK_LONG_LIVED_TOKEN`, `FACEBOOK_PAGE_ID`, `FACEBOOK_PAGE_ACCESS_TOKEN`, aur `INSTAGRAM_BUSINESS_ACCOUNT_ID` sirf manual Graph API Explorer testing ke liye thay — **yeh zaroori nahi hain** kyunke app OAuth ke baad tokens khud Neon DB (`social_accounts`) mein encrypt karke save kar deti hai.

---

### Step 10: LinkedIn Developers Setup
1. [https://www.linkedin.com/developers/apps](https://www.linkedin.com/developers/apps) par jayein → **Create App**.
2. App Name: `Social Copilot`, LinkedIn Page (apna ya dummy page create karke select karein), Logo upload karein → Create.
3. **Products** tab mein jayein aur Request Access karein:
   - **Sign In with LinkedIn using OpenID Connect**
   - **Share on LinkedIn**
4. **Auth** tab mein jayein:
   - **OAuth 2.0 settings** → **Authorized redirect URLs for your app** → Edit → Add:
     - `http://localhost:3000/api/oauth/linkedin/callback`
     - `https://AAPKA-TUNNEL-URL/api/oauth/linkedin/callback`
   - **Client ID** aur **Primary Client Secret** copy karein.
5. `.env` mein paste karein:
   ```env
   LINKEDIN_CLIENT_ID=aapka_linkedin_client_id
   LINKEDIN_CLIENT_SECRET=aapka_linkedin_client_secret
   ```

---

### Step 11: TikTok Developers (Sandbox Testing ke liye)
1. [https://developers.tiktok.com](https://developers.tiktok.com) par jayein → **Manage Apps** → **Connect an App**.
2. App create karne ke baad **Sandbox** mode ON karein (video upload testing ke liye app review ke bina Sandbox best hai).
3. **Products** add karein:
   - **Login Kit**
   - **Content Posting API** (Direct Post / Upload enable karein)
4. **Scopes** enable karein:
   - `user.info.basic`, `user.info.profile`, `user.info.stats`, `video.upload`, `video.publish`
5. **Login Kit** → **Redirect URI** mein **EXACT** apna HTTPS tunnel URL add karein (TikTok `localhost` accept nahi karta!):
   - `https://AAPKA-TUNNEL-URL/api/oauth/tiktok/callback`
6. **Sandbox → Target Users** mein apna test TikTok account add karein.
   - **IMPORTANT:** Unaudited / Sandbox apps sirf **Private Account** par video post kar sakti hain! Apne TikTok mobile app mein jayein → **Profile → Settings and Privacy → Privacy → Private Account = ON**.
7. **Client Key** aur **Client Secret** copy karke `.env` mein paste karein *(sirf **EK** `TIKTOK_REDIRECT_URI` line rakhein — duplicate line mat dalein!)*:
   ```env
   TIKTOK_CLIENT_ID="aapka_tiktok_client_key"
   TIKTOK_CLIENT_SECRET="aapka_tiktok_client_secret"
   TIKTOK_REDIRECT_URI="https://AAPKA-TUNNEL-URL/api/oauth/tiktok/callback"
   TIKTOK_API_VERSION="v2"
   ```

---

### Step 12: Twitter / X (Optional)
1. [https://developer.x.com](https://developer.x.com) par App banayein → OAuth 2.0 enable karein.
2. Callback URL: `https://AAPKA-TUNNEL-URL/api/oauth/twitter/callback`
3. `.env` mein paste karein:
   ```env
   TWITTER_CLIENT_ID=
   TWITTER_CLIENT_SECRET=
   ```

---

## 3. Roz App Chalane ka Sahi Order (4 Terminals)

| Terminal | Command | Kya karta hai |
| :--- | :--- | :--- |
| **Terminal 1** (Sirf jab schema change ho) | `npx drizzle-kit push` | Neon DB mein saari tables create/sync karta hai |
| **Terminal 2** | `npm run dev` | Express API + React Vite app `http://localhost:3000` par chalata hai |
| **Terminal 3** | `npm run inngest` | Inngest Dev Server `http://localhost:8288` par chalata hai |
| **Terminal 4** | `cloudflared tunnel --protocol http2 --url http://localhost:3000` *(ya `ngrok http 3000` / VS Code Dev Tunnel)* | Public HTTPS link banata hai OAuth callbacks aur testing ke liye |

> **Important Tip:** Terminal 4 se naya HTTPS link mile to usay `.env` (`APP_URL`, `NEXT_PUBLIC_APP_URL`, `META_OAUTH_REDIRECT_URI`, aur `TIKTOK_REDIRECT_URI`) + Developer Portals (TikTok, Meta, YouTube, LinkedIn) ke Redirect URIs mein update karein, aur Terminal 2 (`npm run dev`) ko restart karein.

---

## 4. Quick Checklist — Redirect URIs Reference

Jab aapka tunnel URL `https://YOUR-DOMAIN` ho:
- **YouTube:** `https://YOUR-DOMAIN/api/oauth/youtube/callback`
- **Facebook:** `https://YOUR-DOMAIN/api/oauth/facebook/callback`
- **Instagram:** `https://YOUR-DOMAIN/api/oauth/instagram/callback`
- **LinkedIn:** `https://YOUR-DOMAIN/api/oauth/linkedin/callback`
- **TikTok:** `https://YOUR-DOMAIN/api/oauth/tiktok/callback`
- **Twitter/X:** `https://YOUR-DOMAIN/api/oauth/twitter/callback`
- **Clerk Webhook:** `https://YOUR-DOMAIN/api/webhook/clerk`
- **Inngest Sync:** `https://YOUR-DOMAIN/api/inngest`
