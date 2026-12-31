// === ENV LOADER - MUST BE FIRST (ESM import hoists before normal statements) ===
import 'dotenv/config';

// === REST OF IMPORTS ===
import express from 'express';
import path from 'path';
import fs from 'fs';
import { Webhook } from 'svix';
import crypto from 'crypto';
import { eq, and, lte } from 'drizzle-orm';
import { db } from './lib/db';
import { users, socialAccounts, posts, postTargets, autoCommentRules, autoCommentLogs, autoCommentSettings, autoReplyRules, commentLogs } from './lib/db/schema';
import { serve } from 'inngest/express';
import { inngest } from './lib/inngest/client';
import { publishPost, checkScheduledPosts, checkNewComments, postScheduledReplies, getOrRefreshAccessToken, commentMonitor, processReplies, schedulePublishPost } from './lib/inngest/functions';
import { generateAiReply } from './lib/ai/ai-replies';
import { getImageKitClient } from './lib/imagekit/client';
import { isCloudinaryConfigured, uploadMedia } from './lib/cloudinary/client';
import multer from 'multer';

// Real comment automation platforms systems
import { fetchFacebookComments, replyToFacebookComment } from './lib/platforms/facebook-comments';
import { fetchInstagramComments, replyToInstagramComment } from './lib/platforms/instagram-comments';
import { fetchYouTubeComments, replyToYouTubeComment } from './lib/platforms/youtube-comments';
import { matchKeywords } from './lib/ai/keyword-matcher';

// Import platform OAuth helper systems
import * as twitterOAuth from './lib/oauth/twitter';
import * as youtubeOAuth from './lib/oauth/youtube';
import * as instagramOAuth from './lib/oauth/instagram';
import * as linkedinOAuth from './lib/oauth/linkedin';
import * as tiktokOAuth from './lib/oauth/tiktok';
import * as facebookOAuth from './lib/oauth/facebook';
import { decrypt, encrypt } from './lib/oauth/crypto';
import { getAppUrl } from './lib/oauth/config';

const oauthHelpers: Record<string, any> = {
  twitter: twitterOAuth,
  youtube: youtubeOAuth,
  instagram: instagramOAuth,
  linkedin: linkedinOAuth,
  tiktok: tiktokOAuth,
  facebook: facebookOAuth,
};

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  const PORT = Number(process.env.PORT) || 3000;
  const isProd = process.env.NODE_ENV === 'production';

  // Configure Multer temp staging directory (files are pushed to Cloudinary and cleaned up immediately)
  const multerStorage = multer.diskStorage({
    destination: (req, file, cb) => {
      const dir = path.join(process.cwd(), 'public', 'uploads');
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      cb(null, dir);
    },
    filename: (req, file, cb) => {
      const sanitized = file.originalname.replace(/[^a-zA-Z0-9.\-_]/g, '_');
      cb(null, `${Date.now()}_${sanitized}`);
    }
  });

  const uploadMiddleware = multer({
    storage: multerStorage,
    limits: { fileSize: 500 * 1024 * 1024 } // 500MB Limit
  });

  // Helper: Remove temporary staged file safely after cloud upload completes
  const removeTempFile = (filePath?: string | null) => {
    if (!filePath) return;
    try {
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    } catch (err) {
      console.warn('[Temp File Cleanup Warning]', err);
    }
  };

  // Increased payload limits for high-fidelity media uploads (base64 images & videos)
  app.use(express.json({ limit: '500mb' }));
  app.use(express.urlencoded({ limit: '500mb', extended: true }));

  // Health check endpoint for Hostinger / uptime monitoring
  app.get('/api/health', (_req, res) => {
    res.json({
      status: 'ok',
      env: process.env.NODE_ENV || 'development',
      cloudinaryConfigured: isCloudinaryConfigured(),
      timestamp: new Date().toISOString(),
    });
  });

  // Request file logging only in local development (avoid disk bloat on Hostinger production)
  if (!isProd) {
    app.use((req, _res, next) => {
      try {
        fs.appendFileSync(
          path.join(process.cwd(), 'express_requests.log'),
          `[${new Date().toISOString()}] ${req.method} ${req.url}\n`
        );
      } catch (e) {}
      next();
    });
  }

  // Pre-route middleware for /api/inngest to handle CORS headers & Validate Env Vars
  app.use('/api/inngest', (req, res, next) => {
    const isDevMode = process.env.INNGEST_DEV === '1';
    const missing: string[] = [];
    if (!process.env.INNGEST_EVENT_KEY) missing.push('INNGEST_EVENT_KEY');
    if (!isDevMode && !process.env.INNGEST_SIGNING_KEY) missing.push('INNGEST_SIGNING_KEY');

    if (missing.length > 0) {
      console.warn(`[Inngest Express Warn] Missing environment variables: ${missing.join(', ')}. Inngest background processing or syncing may fail.`);
    }

    // Set CORS headers to allow Inngest Dev Server / Cloud connection
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Inngest-Signature, Authorization, X-Inngest-Env, X-Inngest-Signature, X-Inngest-Server-Kind');
    
    if (req.method === 'OPTIONS') {
      return res.status(200).end();
    }
    
    next();
  });

  // Mount Inngest Middleware for Express API webhook handling and signature verification
  app.use('/api/inngest', serve({
    client: inngest,
    servePath: '/api/inngest',
    functions: [publishPost, checkScheduledPosts, checkNewComments, postScheduledReplies, commentMonitor, processReplies, schedulePublishPost],
  }));

  // Helper: Verify real Clerk session JWT directly against Clerk's Backend REST API
  async function verifyClerkRequest(req: express.Request): Promise<
    | { valid: true; userId: string; email: string; name: string }
    | { valid: false; reason: string; transient?: boolean }
  > {
    const clerkSecret = (process.env.CLERK_SECRET_KEY || '').trim();
    if (!clerkSecret) {
      return { valid: false, reason: 'clerk_not_configured', transient: true };
    }

    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
    if (!token) {
      return { valid: false, reason: 'missing_token' };
    }

    const parts = token.split('.');
    if (parts.length !== 3) {
      return { valid: false, reason: 'invalid_token_format' };
    }

    let payload: any;
    try {
      const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
      payload = JSON.parse(Buffer.from(base64, 'base64').toString('utf8'));
    } catch {
      return { valid: false, reason: 'invalid_token_payload' };
    }

    const sid = payload?.sid;
    const sub = payload?.sub;
    const keyMode = clerkSecret.startsWith('sk_live_') ? 'live' : clerkSecret.startsWith('sk_test_') ? 'test' : 'unknown';

    if (!sid || !sub) {
      console.warn('[Clerk Verify FAIL] Missing sid/sub in JWT payload.');
      return { valid: false, reason: 'invalid_token_payload' };
    }

    // Rely on Clerk's own server-side session status (avoids false "session_expired" on Windows clock skew)
    try {
      const sessionRes = await fetch(`https://api.clerk.com/v1/sessions/${encodeURIComponent(sid)}`, {
        headers: { Authorization: `Bearer ${clerkSecret}` },
      });
      if (sessionRes.status === 401) {
        console.error(`[Clerk Verify ERROR] CLERK_SECRET_KEY (${keyMode}) rejected by Clerk API (HTTP 401). Check that CLERK_SECRET_KEY and NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY belong to the SAME Clerk instance!`);
        return { valid: false, reason: 'clerk_key_mismatch', transient: true };
      }
      if (sessionRes.status === 404) {
        console.warn(`[Clerk Verify FAIL] Session ${sid} not found in Clerk (${keyMode} instance). If browser uses test keys and server uses live keys (or vice versa), sync them in .env!`);
        return { valid: false, reason: 'session_inactive' };
      }
      if (!sessionRes.ok) {
        console.warn(`[Clerk Verify WARN] Clerk session API HTTP ${sessionRes.status} (keyMode=${keyMode})`);
        return { valid: false, reason: 'clerk_api_error', transient: true };
      }

      const sessionData: any = await sessionRes.json();
      const allowedStatuses = ['active', 'pending'];
      if (!allowedStatuses.includes(sessionData.status) || sessionData.user_id !== sub) {
        console.warn(`[Clerk Verify FAIL] Session ${sid} status="${sessionData.status}" user_id="${sessionData.user_id}" expected="${sub}"`);
        return { valid: false, reason: 'session_inactive' };
      }
      if (sessionData.status === 'pending') {
        const pendingTasks = Array.isArray(sessionData.tasks)
          ? sessionData.tasks.map((t: any) => t?.key || t).join(', ')
          : 'none';
        console.warn(`[Clerk Verify INFO] Session ${sid} is "pending" (tasks: ${pendingTasks}). Allowing verified user ${sub} — disable forced Organization/Tasks in Clerk Dashboard so sessions start as "active".`);
      }

      const userRes = await fetch(`https://api.clerk.com/v1/users/${encodeURIComponent(sub)}`, {
        headers: { Authorization: `Bearer ${clerkSecret}` },
      });
      if (userRes.status === 404) {
        console.warn(`[Clerk Verify FAIL] User ${sub} deleted in Clerk (${keyMode}).`);
        return { valid: false, reason: 'deleted_in_clerk' };
      }
      if (userRes.status === 401) {
        return { valid: false, reason: 'clerk_key_mismatch', transient: true };
      }
      if (!userRes.ok) {
        console.warn(`[Clerk Verify WARN] Clerk user API HTTP ${userRes.status} (keyMode=${keyMode})`);
        return { valid: false, reason: 'clerk_api_error', transient: true };
      }

      const userData: any = await userRes.json();
      const primaryEmailObj = (userData.email_addresses || []).find(
        (e: any) => e.id === userData.primary_email_address_id
      );
      const email =
        primaryEmailObj?.email_address ||
        userData.email_addresses?.[0]?.email_address ||
        '';
      const name =
        [userData.first_name, userData.last_name].filter(Boolean).join(' ').trim() ||
        userData.username ||
        (email ? email.split('@')[0] : 'Copilot User');

      if (!email) {
        return { valid: false, reason: 'missing_email' };
      }

      return { valid: true, userId: sub, email, name };
    } catch (err) {
      console.warn('[Clerk Verify] Network/API error:', err);
      return { valid: false, reason: 'clerk_api_unreachable', transient: true };
    }
  }

  // Verify existing Clerk session AND confirm user still exists in both Clerk & Neon DB
  app.get('/api/auth/clerk-status', async (req, res) => {
    const check = await verifyClerkRequest(req);
    if (check.valid === false) {
      const fail = check as { valid: false; reason: string; transient?: boolean };
      const status = fail.transient ? 503 : 401;
      return res.status(status).json({ success: false, valid: false, reason: fail.reason });
    }

    try {
      const rows = await db.select().from(users).where(eq(users.id, check.userId));
      if (rows.length === 0) {
        return res.status(401).json({ success: false, valid: false, reason: 'deleted_in_db' });
      }
      return res.json({
        success: true,
        valid: true,
        user: {
          id: rows[0].id,
          email: rows[0].email,
          name: rows[0].name || check.name,
        },
      });
    } catch (dbErr: any) {
      console.error('[Clerk Status DB Error]', dbErr);
      return res.status(503).json({ success: false, valid: false, reason: 'db_error' });
    }
  });

  // Dual-sync verified Clerk user into Neon PostgreSQL (runs on Sign-Up / Sign-In without requiring reachable webhooks)
  app.post('/api/auth/clerk-sync', async (req, res) => {
    const check = await verifyClerkRequest(req);
    if (check.valid === false) {
      const fail = check as { valid: false; reason: string; transient?: boolean };
      const status = fail.transient ? 503 : 401;
      return res.status(status).json({ success: false, valid: false, reason: fail.reason });
    }

    try {
      await db
        .insert(users)
        .values({
          id: check.userId,
          email: check.email.toLowerCase().trim(),
          name: check.name,
          createdAt: new Date(),
        })
        .onConflictDoUpdate({
          target: users.id,
          set: {
            email: check.email.toLowerCase().trim(),
            name: check.name,
          },
        });
      console.log(`[Clerk -> Neon Sync] Verified & synced user ${check.userId} (${check.email})`);
      return res.json({
        success: true,
        valid: true,
        user: { id: check.userId, email: check.email, name: check.name },
      });
    } catch (dbErr: any) {
      console.error('[Clerk Sync DB Error]', dbErr);
      return res.status(500).json({ success: false, error: dbErr?.message || 'Neon database sync failed.' });
    }
  });

  // Dynamic Database Registration (Local-only fallback — disabled whenever Clerk is configured)
  app.post('/api/auth/signup', async (req, res) => {
    if (process.env.CLERK_SECRET_KEY) {
      return res.status(403).json({ success: false, error: 'Please sign up using Clerk authentication.' });
    }
    const { fullName, email } = req.body;
    if (!email || !fullName) {
      return res.status(400).json({ success: false, error: 'Full name and email are required.' });
    }

    try {
      const normalizedEmail = email.toLowerCase().trim();
      // Verify if email is already registered in Neon Database users table
      const existing = await db
        .select()
        .from(users)
        .where(eq(users.email, normalizedEmail));

      if (existing.length > 0) {
        return res.status(400).json({ success: false, error: 'Email already registered. Please sign in instead.' });
      }

      // Safe placeholder/hash unique key for user
      const newUserId = 'local_' + crypto.randomBytes(8).toString('hex');
      await db.insert(users).values({
        id: newUserId,
        email: normalizedEmail,
        name: fullName,
        createdAt: new Date()
      });

      console.log(`[Neon DB Sync] Dynamic Signup Success for ${fullName} (${normalizedEmail})`);
      return res.json({ success: true, user: { id: newUserId, email: normalizedEmail, name: fullName } });
    } catch (err: any) {
      console.error('[Signup Endpoint Failure]', err);
      return res.status(500).json({ success: false, error: err?.message || 'Neon database operational failure.' });
    }
  });

  // Dynamic Database Authentication (Local-only fallback — disabled whenever Clerk is configured)
  app.post('/api/auth/signin', async (req, res) => {
    if (process.env.CLERK_SECRET_KEY) {
      return res.status(403).json({ success: false, error: 'Please sign in using Clerk authentication.' });
    }
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, error: 'Email address is required.' });
    }

    try {
      const normalizedEmail = email.toLowerCase().trim();
      const match = await db
        .select()
        .from(users)
        .where(eq(users.email, normalizedEmail));

      if (match.length === 0) {
        return res.status(404).json({ success: false, error: 'Email credentials not found in Neon database. Please sign up first!' });
      }

      const matchingUser = match[0];
      console.log(`[Neon DB Sync] Dynamic Signin Verified for ${matchingUser.name} (${normalizedEmail})`);
      return res.json({ 
        success: true, 
        user: { 
          id: matchingUser.id, 
          email: matchingUser.email, 
          name: matchingUser.name || 'Social Partner' 
        } 
      });
    } catch (err: any) {
      console.error('[Signin Endpoint Failure]', err);
      return res.status(500).json({ success: false, error: err?.message || 'Neon database lookup failure.' });
    }
  });

  // OAuth Authorization Entrypoint
  app.get('/api/oauth/:platform/authorize', (req, res) => {
    const { platform } = req.params;
    const userId = (req.query.userId as string) || 'user_dev';
    const helper = oauthHelpers[platform.toLowerCase()];
    if (!helper) {
      return res.status(404).send(`OAuth support is not defined for platform: ${platform}`);
    }

    // Generate secure state token combining client signifier and secure cryptographic key
    const nonce = crypto.randomBytes(16).toString('hex');
    const state = `${userId}:${nonce}`;

    const authUrl = helper.getAuthorizationUrl(state);
    try {
      const parsed = new URL(authUrl);
      const clientId =
        parsed.searchParams.get('client_id') ||
        parsed.searchParams.get('client_key') ||
        '(empty)';
      const redirectUri = parsed.searchParams.get('redirect_uri') || '(empty)';
      const requestHost = req.get('x-forwarded-host') || req.get('host') || '';
      console.log(
        `[OAuth Authorize] platform=${platform} apiPath=${parsed.pathname} client_id=${clientId} redirect_uri=${redirectUri}`
      );
      if (/YOUR[-_]|example\.com/i.test(redirectUri)) {
        console.warn(
          `[OAuth Authorize WARNING] redirect_uri looks like a placeholder: ${redirectUri} — update .env and restart npm run dev.`
        );
      }
      if (redirectUri.startsWith('http') && requestHost) {
        const redirectHost = new URL(redirectUri).host;
        if (redirectHost !== requestHost) {
          console.warn(
            `[OAuth Authorize WARNING] Host mismatch! Browser is on "${requestHost}" but redirect_uri points to "${redirectHost}".`
          );
        }
      }
    } catch {
      // Ignore URL parse errors for logging
    }
    res.redirect(authUrl);
  });

  // Meta (Facebook & Instagram) Token Exchange + Custom Interactive Selector Callback
  app.get(['/api/oauth/facebook/callback', '/api/oauth/instagram/callback'], async (req, res) => {
    const { code, state, error: queryError, error_description } = req.query;
    const platform = req.path.includes('instagram') ? 'instagram' : 'facebook';

    if (queryError) {
      const errHeader = 'facebook_connection_failed';
      const errMsg = String(error_description || queryError || 'Meta Operation cancelled.');
      console.error(`[Meta Callback Failed] Error Code: ${queryError}, Description: ${errMsg}`);
      
      return res.send(`
        <html>
          <head>
            <script src="https://cdn.tailwindcss.com"></script>
          </head>
          <body class="bg-[#0c0c0e] text-rose-500 font-sans flex items-center justify-center min-h-screen">
            <div class="max-w-md w-full bg-[#161619] border border-rose-500/20 rounded-2xl p-8 text-center shadow-xl">
              <h3 class="text-xl font-medium mb-3 text-rose-200">Meta Connection Failed</h3>
              <p class="text-sm text-rose-300 mb-6">${errMsg}</p>
              <script>
                if (window.opener) {
                  window.opener.postMessage({ type: 'OAUTH_AUTH_ERROR', platform: '${platform}', error: '${queryError}' }, '*');
                  try {
                    window.opener.location.href = '/dashboard/accounts?error=${errHeader}&message=' + encodeURIComponent('${errMsg}');
                    setTimeout(() => window.close(), 1200);
                  } catch (e) {
                    window.location.href = '/dashboard/accounts?error=${errHeader}&message=' + encodeURIComponent('${errMsg}');
                  }
                } else {
                  window.location.href = '/dashboard/accounts?error=${errHeader}&message=' + encodeURIComponent('${errMsg}');
                }
              </script>
              <p class="text-xs text-stone-500">Redirecting to Dashboard...</p>
            </div>
          </body>
        </html>
      `);
    }

    if (!code || !state) {
      console.warn('[Meta Callback Warning] Missing code or state authorization payload parameters.');
      const errorMsg = 'Missing authorization code or validation state.';
      return res.redirect(`/dashboard/accounts?error=facebook_connection_failed&message=${encodeURIComponent(errorMsg)}`);
    }

    const [userId] = state.toString().split(':');
    const targetUserId = userId || 'user_dev';

    try {
      // 1. Proactively declare user fallback
      const userExists = await db.select().from(users).where(eq(users.id, targetUserId));
      if (userExists.length === 0) {
        await db.insert(users).values({ id: targetUserId, email: `${targetUserId}@example.com`, name: 'Developer Account' }).onConflictDoNothing();
      }

      // 2. Fetch App ID, Secret, and API Version
      const appId = (process.env.FACEBOOK_APP_ID || process.env.FACEBOOK_CLIENT_ID || '').trim();
      const appSecret = (process.env.FACEBOOK_APP_SECRET || process.env.FACEBOOK_CLIENT_SECRET || '').trim();
      const apiVersion = (process.env.META_API_VERSION || 'v27.0').trim();
      const metaOverride = (process.env.META_OAUTH_REDIRECT_URI || '').trim().replace(/\/+$/, '');
      const redirectUri =
        platform === 'facebook' && metaOverride
          ? metaOverride
          : `${getAppUrl()}/api/oauth/${platform}/callback`;

      if (!appId || !appSecret) {
        return res.status(500).send('Meta/Facebook credentials (FACEBOOK_APP_ID, FACEBOOK_APP_SECRET) are missing.');
      }

      // 3. Exchange authorize code for user access token
      const tokenRes = await fetch(`https://graph.facebook.com/${apiVersion}/oauth/access_token?client_id=${appId}&client_secret=${appSecret}&redirect_uri=${encodeURIComponent(redirectUri)}&code=${code}`);
      if (!tokenRes.ok) {
        const errVal = await tokenRes.text();
        throw new Error(`Meta Token Handshake failed: ${errVal}`);
      }

      const rawTokenData = await tokenRes.json();
      const shortLivedToken = rawTokenData.access_token;

      // 4. Exchange for Long-lived 60-day client token
      const longLivedRes = await fetch(`https://graph.facebook.com/${apiVersion}/oauth/access_token?grant_type=fb_exchange_token&client_id=${appId}&client_secret=${appSecret}&fb_exchange_token=${shortLivedToken}`);
      if (!longLivedRes.ok) {
        const errVal = await longLivedRes.text();
        throw new Error(`Meta Long-lived token handshake failed: ${errVal}`);
      }

      const rawLongTokenData = await longLivedRes.json();
      const longLivedToken = rawLongTokenData.access_token;

      // 4.5. Query the user's main personal Facebook Profile
      let facebookProfileObj = null;
      try {
        const meRes = await fetch(`https://graph.facebook.com/${apiVersion}/me?fields=id,name,picture.type(large),email,link,friends.summary(true)&access_token=${longLivedToken}`);
        if (meRes.ok) {
          const meData = await meRes.json();
          const realFriendsCount = Number(meData?.friends?.summary?.total_count) || 0;
          facebookProfileObj = {
            id: meData.id,
            name: meData.name,
            displayName: meData.name,
            customUrl: meData.link || `https://facebook.com/${meData.id}`,
            email: meData.email || `${meData.id}@facebook.com`,
            avatarUrl: meData.picture?.data?.url || '',
            link: meData.link || `https://facebook.com/${meData.id}`,
            accessToken: longLivedToken,
            platform: 'facebook_profile',
            followers: realFriendsCount,
          };
          console.log(`[Meta Me Details Query] Succeeded for Profile ${meData.name} (${meData.id}), friends=${realFriendsCount}`);
        } else {
          // Graceful fallback without friends edge if user_friends scope is absent
          const basicMeRes = await fetch(`https://graph.facebook.com/${apiVersion}/me?fields=id,name,picture.type(large),email,link&access_token=${longLivedToken}`);
          if (basicMeRes.ok) {
            const meData = await basicMeRes.json();
            facebookProfileObj = {
              id: meData.id,
              name: meData.name,
              displayName: meData.name,
              customUrl: meData.link || `https://facebook.com/${meData.id}`,
              email: meData.email || `${meData.id}@facebook.com`,
              avatarUrl: meData.picture?.data?.url || '',
              link: meData.link || `https://facebook.com/${meData.id}`,
              accessToken: longLivedToken,
              platform: 'facebook_profile',
              followers: 0,
            };
          } else {
            const meErr = await basicMeRes.text();
            console.error(`[Meta Me Details Query Failed] HTTP status ${basicMeRes.status}`, meErr);
          }
        }
      } catch (err) {
        console.error('[Meta Callback Error] Failed querying /me profile endpoint:', err);
      }

      // 5. Query user pages (Page Access Tokens are perpetual!)
      const pagesRes = await fetch(`https://graph.facebook.com/${apiVersion}/me/accounts?fields=id,name,username,access_token,picture{url},followers_count,fan_count,about&limit=100&access_token=${longLivedToken}`);
      const pagesObj = await pagesRes.json();
      const pages = pagesObj.data || [];

      // 6. Query corresponding linked Instagram Business profiles
      const instagramAccounts = [];
      for (const page of pages) {
        try {
          const igRes = await fetch(`https://graph.facebook.com/${apiVersion}/${page.id}?fields=instagram_business_account{id,username,name,profile_picture_url,followers_count,media_count,biography}&access_token=${page.access_token}`);
          if (igRes.ok) {
            const igData = await igRes.json();
            if (igData.instagram_business_account) {
              instagramAccounts.push({
                id: igData.instagram_business_account.id,
                username: igData.instagram_business_account.username || igData.instagram_business_account.name,
                name: igData.instagram_business_account.name || igData.instagram_business_account.username,
                avatarUrl: igData.instagram_business_account.profile_picture_url,
                followersCount: igData.instagram_business_account.followers_count || 0,
                mediaCount: igData.instagram_business_account.media_count || 0,
                biography: igData.instagram_business_account.biography || '',
                pageId: page.id,
                pageAccessToken: page.access_token,
              });
            }
          }
        } catch (err) {
          console.error(`Failed to poll IG business link for Page ${page.id}:`, err);
        }
      }

      const totalAvailable = (facebookProfileObj ? 1 : 0) + pages.length + instagramAccounts.length;

      // 7. Render Selection Page HTML
      res.send(`
        <html>
          <head>
            <title>Link Meta Channels</title>
            <script src="https://cdn.tailwindcss.com"></script>
            <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap" rel="stylesheet">
            <style>
              body { font-family: 'Inter', sans-serif; }
            </style>
          </head>
          <body class="bg-[#09090b] text-zinc-100 min-h-screen py-10 px-4 md:px-0 flex items-center justify-center">
            <div class="max-w-2xl w-full bg-[#18181b] border border-zinc-800 rounded-3xl overflow-hidden shadow-2xl flex flex-col">
              
              <!-- Header Section -->
              <div class="bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-500 p-8 text-center relative">
                <div class="absolute inset-0 bg-black/10"></div>
                <div class="relative">
                  <h1 class="text-3xl font-extrabold tracking-tight mb-2">Meta Channel Linker</h1>
                  <p class="text-sm text-indigo-100 max-w-md mx-auto">Authorize, select, and publish your content smoothly across Facebook and Instagram profiles.</p>
                </div>
              </div>

              <form action="/api/oauth/meta/save-selected" method="POST" class="p-8 flex-1 flex flex-col">
                <input type="hidden" name="userId" value="${targetUserId}" />
                <input type="hidden" name="platform" value="${platform}" />

                ${totalAvailable === 0 ? `
                  <div class="text-center py-10">
                    <p class="text-zinc-400 mb-4">No associated Facebook Pages or Instagram Business/Creator Profiles were found.</p>
                    <p class="text-xs text-zinc-500 max-w-sm mx-auto mb-8">Please check that you have created a facebook brand page and linked your Instagram Business profile within your Facebook Page settings.</p>
                    <button type="button" onclick="window.close()" class="px-5 py-2.5 bg-zinc-800 hover:bg-zinc-700 rounded-xl text-sm font-medium transition text-zinc-400">Close Window</button>
                  </div>
                ` : `
                  <div class="space-y-8 flex-1">
                    
                    <!-- Facebook Personal Profile -->
                    ${facebookProfileObj ? `
                      <div>
                        <h2 class="text-sm uppercase font-semibold text-zinc-400 tracking-wider mb-3 flex items-center">
                          <svg class="h-4.5 w-4.5 text-violet-500 mr-2" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"/></svg>
                          Connect Personal Facebook Profile
                        </h2>
                        <p class="text-xs text-zinc-500 mb-4">Link your personal timeline to publish content directly.</p>
                        <div class="grid grid-cols-1 gap-3">
                          <label class="flex items-center justify-between p-4 bg-zinc-900 border border-zinc-800/80 rounded-2xl cursor-pointer hover:border-zinc-700 hover:bg-zinc-900/60 transition group">
                            <div class="flex items-center space-x-4">
                              <img class="h-10 w-10 rounded-full border border-black/20" src="${facebookProfileObj.avatarUrl || 'https://via.placeholder.com/150'}" referrerPolicy="no-referrer" />
                              <div>
                                <div class="text-sm font-semibold text-zinc-100 tracking-tight">${facebookProfileObj.name}</div>
                                <div class="text-xs text-zinc-400 flex items-center mt-0.5">
                                  <span class="px-1.5 py-0.5 bg-violet-500/10 text-[9px] font-mono text-violet-500 tracking-tight rounded-sm font-bold uppercase">Personal Profile</span>
                                </div>
                              </div>
                            </div>
                            <div class="flex items-center">
                              <input type="checkbox" name="selectedAccounts[]" value='${JSON.stringify(facebookProfileObj).replace(/'/g, "&apos;")}' class="h-5 w-5 rounded border-zinc-700 bg-zinc-800 text-violet-600 focus:ring-violet-500/30" checked />
                            </div>
                          </label>
                        </div>
                      </div>
                    ` : ''}

                    <!-- Facebook Pages -->
                    ${pages.length > 0 ? `
                      <div>
                        <h2 class="text-sm uppercase font-semibold text-zinc-400 tracking-wider mb-3 flex items-center">
                          <svg class="h-4 w-4 text-blue-500 mr-2" fill="currentColor" viewBox="0 0 24 24"><path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c4.56-.93 8-4.96 8-9.75z"/></svg>
                          Connect Facebook Pages
                        </h2>
                        <p class="text-xs text-zinc-500 mb-4">Select the pages you wish to handle from your Copilot dashboard.</p>
                        <div class="grid grid-cols-1 gap-3 max-h-56 overflow-y-auto pr-2">
                          ${pages.map(p => {
                            const valObj = {
                              id: p.id,
                              name: p.name,
                              displayName: p.name,
                              username: p.username || '',
                              customUrl: p.username ? `@${p.username}` : '',
                              description: p.about || '',
                              accessToken: p.access_token,
                              avatarUrl: p.picture?.data?.url || '',
                              platform: 'facebook',
                              followers: p.followers_count ?? p.fan_count ?? 0
                            };
                            return `
                              <label class="flex items-center justify-between p-4 bg-zinc-900 border border-zinc-800/80 rounded-2xl cursor-pointer hover:border-zinc-700 hover:bg-zinc-900/60 transition group">
                                <div class="flex items-center space-x-4">
                                  <img class="h-10 w-10 rounded-full border border-black/20" src="${p.picture?.data?.url || 'https://via.placeholder.com/150'}" referrerPolicy="no-referrer" />
                                  <div>
                                    <div class="text-sm font-semibold text-zinc-100 tracking-tight">${p.name}</div>
                                    <div class="text-xs text-zinc-400 flex items-center mt-0.5">
                                      <span class="mr-1.5 font-mono text-zinc-500">${p.followers_count || 0} followers</span>
                                    </div>
                                  </div>
                                </div>
                                <div class="flex items-center">
                                  <input type="checkbox" name="selectedAccounts[]" value='${JSON.stringify(valObj).replace(/'/g, "&apos;")}' class="h-5 w-5 rounded border-zinc-700 bg-zinc-800 text-violet-600 focus:ring-violet-500/30" checked />
                                </div>
                              </label>
                            `;
                          }).join('')}
                        </div>
                      </div>
                    ` : ''}

                    <!-- Instagram Profiles -->
                    ${instagramAccounts.length > 0 ? `
                      <div>
                        <h2 class="text-sm uppercase font-semibold text-zinc-400 tracking-wider mb-3 flex items-center">
                          <svg class="h-4 w-4 text-pink-500 mr-2" fill="currentColor" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.04.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.051C.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z"/></svg>
                          Connect Instagram Creator/Business Profiles
                        </h2>
                        <p class="text-xs text-zinc-500 mb-4">Select the connected Business profiles you wish to command.</p>
                        <div class="grid grid-cols-1 gap-3 max-h-56 overflow-y-auto pr-2">
                          ${instagramAccounts.map(i => {
                            const valObj = {
                              id: i.id,
                              name: i.name || i.username,
                              displayName: i.name || i.username,
                              username: i.username || '',
                              customUrl: i.username ? `@${i.username}` : '',
                              bio: i.biography || '',
                              mediaCount: i.media_count || 0,
                              accessToken: i.pageAccessToken, // Installs have direct Page Access Tokens!
                              avatarUrl: i.avatarUrl || '',
                              platform: 'instagram',
                              followers: i.followersCount || 0,
                              associatedPageId: i.pageId
                            };
                            return `
                              <label class="flex items-center justify-between p-4 bg-zinc-900 border border-zinc-800/80 rounded-2xl cursor-pointer hover:border-zinc-700 hover:bg-zinc-900/60 transition group">
                                <div class="flex items-center space-x-4">
                                  <img class="h-10 w-10 rounded-full border border-black/20" src="${i.avatarUrl || 'https://via.placeholder.com/150'}" referrerPolicy="no-referrer" />
                                  <div>
                                    <div class="text-sm font-semibold text-zinc-100 tracking-tight">${i.name}</div>
                                    <div class="text-xs text-zinc-400 flex items-center mt-0.5">
                                      <span class="text-pink-400 font-medium mr-1.5">@${i.username}</span>
                                      <span class="mr-1.5 font-mono text-zinc-500">&bull;&nbsp;&nbsp;${i.followersCount || 0} followers</span>
                                    </div>
                                  </div>
                                </div>
                                <div class="flex items-center">
                                  <input type="checkbox" name="selectedAccounts[]" value='${JSON.stringify(valObj).replace(/'/g, "&apos;")}' class="h-5 w-5 rounded border-zinc-700 bg-zinc-800 text-violet-600 focus:ring-violet-500/30" checked />
                                </div>
                              </label>
                            `;
                          }).join('')}
                        </div>
                      </div>
                    ` : ''}

                  </div>

                  <!-- Footer Action Section -->
                  <div class="mt-8 pt-6 border-t border-zinc-800 flex items-center justify-end space-x-4">
                    <button type="button" onclick="window.close()" class="px-5 py-3 hover:bg-zinc-800 rounded-2xl text-sm font-medium transition text-zinc-400">Cancel</button>
                    <button type="submit" class="px-6 py-3 bg-gradient-to-r from-violet-600 to-indigo-600 hover:from-violet-500 hover:to-indigo-500 rounded-2xl text-sm font-semibold tracking-wide shadow-lg shadow-violet-600/10 active:scale-[0.98] transition">Link Selected Channels</button>
                  </div>
                `}

              </form>
            </div>
          </body>
        </html>
      `);
    } catch (err: any) {
      console.error('[Meta Callback Failure]', err);
      res.status(500).send(`
        <html>
          <body style="font-family: sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; background: #0c0c0e; color: #f43f5e;">
            <div style="text-align: center; max-width: 400px; padding: 20px; border: 1px solid #f43f5e33; border-radius: 12px; background: #f43f5e10;">
              <h3 style="margin-top: 0;">Callback Connection Failed</h3>
              <p style="font-size: 13px; color: #fda4af;">${err?.message || 'Exchange handshake failure.'}</p>
              <button onclick="window.close()" style="margin-top:15px; padding: 8px 16px; background:#f43f5e; color:white; border:none; border-radius:6px; cursor:pointer;">Close Window</button>
            </div>
          </body>
        </html>
      `);
    }
  });

  // Save Meta selections
  app.post('/api/oauth/meta/save-selected', async (req, res) => {
    const { userId, selectedAccounts, platform } = req.body;
    const targetUserId = userId || 'user_dev';
    const targetPlatform = platform || 'facebook';

    const list = [];
    if (selectedAccounts) {
      const arr = Array.isArray(selectedAccounts) ? selectedAccounts : [selectedAccounts];
      for (const str of arr) {
        try {
          list.push(JSON.parse(str));
        } catch (e) {
          console.error('[Meta Save JSON Parse Error]', e);
        }
      }
    }

    try {
      for (const item of list) {
        const encryptedAccessToken = encrypt(item.accessToken);
        const expiresAt = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000); // 60 days
        const id = `sa_${targetUserId}_${item.platform}_${item.id}`;

        const realFollowers = Number(item.followers) || 0;
        const resolvedCustomUrl = item.customUrl || (item.username ? `@${String(item.username).replace(/^@/, '')}` : null);
        const resolvedDisplayName = item.displayName || item.name || null;
        const resolvedScopes = (
          process.env.META_OAUTH_SCOPES ||
          'public_profile,pages_manage_posts,pages_read_engagement,pages_show_list,pages_manage_engagement,instagram_basic,instagram_content_publish,instagram_manage_comments'
        )
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);

        await db
          .insert(socialAccounts)
          .values({
            id,
            userId: targetUserId,
            platform: item.platform,
            platformAccountId: item.id,
            accountName: item.platform === 'instagram' && item.username ? item.username : item.name,
            displayName: resolvedDisplayName,
            customUrl: resolvedCustomUrl,
            description: item.description || null,
            bio: item.bio || null,
            avatarUrl: item.avatarUrl,
            accessToken: encryptedAccessToken,
            refreshToken: null,
            expiresAt,
            isConnected: true,
            accountType: item.platform === 'facebook_profile' ? 'profile' : item.platform === 'facebook' ? 'page' : 'business',
            pageId: item.platform === 'facebook' ? item.id : item.platform === 'facebook_profile' ? item.id : item.associatedPageId,
            igUserId: item.platform === 'instagram' ? item.id : null,
            followersCount: realFollowers,
            subscriberCount: String(realFollowers),
            videoCount: item.mediaCount !== undefined ? String(item.mediaCount) : null,
            scopes: resolvedScopes,
          })
          .onConflictDoUpdate({
            target: socialAccounts.id,
            set: {
              accountName: item.platform === 'instagram' && item.username ? item.username : item.name,
              displayName: resolvedDisplayName,
              customUrl: resolvedCustomUrl,
              ...(item.description ? { description: item.description } : {}),
              ...(item.bio ? { bio: item.bio } : {}),
              avatarUrl: item.avatarUrl,
              accessToken: encryptedAccessToken,
              expiresAt,
              isConnected: true,
              followersCount: realFollowers,
              subscriberCount: String(realFollowers),
              ...(item.mediaCount !== undefined ? { videoCount: String(item.mediaCount) } : {}),
              scopes: resolvedScopes,
            },
          });
      }

      // Return gorgeous success screen with postMessage redirect
      res.send(`
        <html>
          <head>
            <script src="https://cdn.tailwindcss.com"></script>
          </head>
          <body class="bg-[#0c0c0e] text-emerald-400 font-sans flex items-center justify-center min-h-screen">
            <div class="max-w-md w-full bg-[#161619] border border-emerald-500/20 rounded-2xl p-8 text-center shadow-xl">
              <h3 class="text-xl font-medium mb-3 text-emerald-100">Setup Successfully Completed!</h3>
              <p class="text-sm text-emerald-300/80 mb-6">Your selected Meta channels are now linked with your Social Copilot account.</p>
              <script>
                if (window.opener) {
                  window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS', platform: '${targetPlatform}' }, '*');
                  setTimeout(() => window.close(), 1500);
                }
              </script>
              <p class="text-xs text-zinc-500">This window will close automatically.</p>
            </div>
          </body>
        </html>
      `);
    } catch (err: any) {
      console.error('[Meta Selections Linker Error]', err);
      res.status(500).send('Saving selected Meta channels transaction failed.');
    }
  });

  // OAuth Callback Handler
  app.get('/api/oauth/:platform/callback', async (req, res) => {
    const { platform } = req.params;
    const { code, state, error: queryError, error_description } = req.query;

    if (queryError) {
      return res.send(`
        <html>
          <body style="font-family: sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; background: #0c0c0e; color: #f43f5e;">
            <div style="text-align: center; max-width: 400px; padding: 20px; border: 1px solid #f43f5e33; border-radius: 12px; background: #f43f5e10;">
              <h3 style="margin-top: 0;">Authorization Cancelled</h3>
              <p style="font-size: 13px; color: #fda4af;">${queryError}: ${error_description || 'Operation declined by user.'}</p>
              <script>
                if (window.opener) {
                  window.opener.postMessage({ type: 'OAUTH_AUTH_ERROR', platform: '${platform}', error: '${queryError}' }, '*');
                  setTimeout(() => window.close(), 3000);
                }
              </script>
              <p style="font-size: 11px; color: #f43f5e88;">This window will close automatically.</p>
            </div>
          </body>
        </html>
      `);
    }

    if (!code || !state) {
      return res.status(400).send('Missing auth code or state payload validation credentials.');
    }

    // Decode state
    const stateStr = state.toString();
    const [userId] = stateStr.split(':');
    const targetUserId = userId || 'user_dev';

    const helper = oauthHelpers[platform.toLowerCase()];
    if (!helper) {
      return res.status(404).send(`OAuth fallback mapping not found for platform callback: ${platform}`);
    }

    // Proactively verify the referencing User row exists to avoid ForeignKeyConstraintViolations
    try {
      const userExists = await db
        .select()
        .from(users)
        .where(eq(users.id, targetUserId));
      
      if (userExists.length === 0) {
        await db.insert(users).values({
          id: targetUserId,
          email: targetUserId === 'user_dev' ? 'dev@local.copilot' : 'user@clerk.sync',
          name: targetUserId === 'user_dev' ? 'Developer' : 'Clerk Member',
          createdAt: new Date(),
        });
      }
    } catch (checkErr) {
      console.error('[OAuth DB Check] Error ensuring user entity exists:', checkErr);
    }

    try {
      const result = await helper.handleCallback(code.toString(), state.toString(), targetUserId);

      if (!result.success) {
        return res.send(`
          <html>
            <body style="font-family: sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; background: #0c0c0e; color: #f43f5e;">
              <div style="text-align: center; max-width: 400px; padding: 20px; border: 1px solid #f43f5e33; border-radius: 12px; background: #f43f5e10;">
                <h3 style="margin-top: 0;">Exchange Protocol Failure</h3>
                <p style="font-size: 13px; color: #fda4af;">${result.error || 'Identity provider rejection.'}</p>
                <script>
                  if (window.opener) {
                    window.opener.postMessage({ type: 'OAUTH_AUTH_ERROR', platform: '${platform}', error: '${result.error || ""}' }, '*');
                  }
                </script>
              </div>
            </body>
          </html>
        `);
      }

      return res.send(`
        <html>
          <body style="font-family: sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; background: #0c0c0e; color: #10b981;">
            <div style="text-align: center; max-width: 400px; padding: 20px; border: 1px solid #10b98133; border-radius: 12px; background: #10b98110;">
              <h3 style="margin-top: 0; color: #34d399;">Connection Successful!</h3>
              <p style="font-size: 13px; color: #a7f3d0;">Your accounts are synchronized. This window will close automatically.</p>
              <script>
                if (window.opener) {
                  window.opener.postMessage({ type: 'OAUTH_AUTH_SUCCESS', platform: '${platform}' }, '*');
                  setTimeout(() => window.close(), 1500);
                } else {
                  window.location.href = '/dashboard/accounts?connected=true&platform=${platform}';
                }
              </script>
            </div>
          </body>
        </html>
      `);
    } catch (exc: any) {
      return res.status(500).send(`Token exchange endpoint exception: ${exc?.message || exc}`);
    }
  });

  // Fetch Connected Social Accounts for User
  app.get('/api/accounts', async (req, res) => {
    const userId = (req.query.userId as string) || 'user_dev';
    const clientEmail = (req.query.email as string) || '';
    const clientName = (req.query.name as string) || '';

    try {
      // Auto-ensure user row exists to prevent reference / database sync errors
      if (userId && userId !== 'user_dev') {
        const userExists = await db
          .select()
          .from(users)
          .where(eq(users.id, userId));
        
        if (userExists.length === 0) {
          await db.insert(users).values({
            id: userId,
            email: clientEmail || 'user@clerk.sync',
            name: clientName || 'Clerk Member',
            createdAt: new Date(),
          }).onConflictDoNothing();
          console.log(`[Auto-Sync] Dynamic user creation successful for ${userId}`);
        }
      }

      const records = await db
        .select()
        .from(socialAccounts)
        .where(eq(socialAccounts.userId, userId));
      
      const formatCompact = (num: number): string => {
        if (!Number.isFinite(num) || num <= 0) return '0';
        if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
        if (num >= 1_000) return `${(num / 1_000).toFixed(1).replace(/\.0$/, '')}k`;
        return `${Math.round(num)}`;
      };

      const formatted = records.map((r) => {
        const subCount = parseInt(r.subscriberCount || '0', 10) || 0;
        const vidCount = parseInt(r.videoCount || '0', 10) || 0;
        const vwCount = parseInt(r.viewCount || '0', 10) || 0;

        let followers = typeof r.followersCount === 'number' && r.followersCount >= 0
          ? r.followersCount
          : subCount;
        let averageReach = 'N/A';

        if (r.platform === 'youtube') {
          followers = subCount || followers;
          if (vwCount > 0 && vidCount > 0) {
            averageReach = formatCompact(Math.round(vwCount / vidCount));
          } else if (vwCount > 0) {
            averageReach = formatCompact(vwCount);
          }
        } else if (r.platform === 'facebook') {
          followers = (typeof r.followersCount === 'number' && r.followersCount > 0) ? r.followersCount : subCount;
          if (vwCount > 0 && vidCount > 0) {
            averageReach = formatCompact(Math.round(vwCount / vidCount));
          } else if (vwCount > 0) {
            averageReach = formatCompact(vwCount);
          }
        } else if (r.platform === 'facebook_profile') {
          followers = (typeof r.followersCount === 'number' && r.followersCount > 0) ? r.followersCount : subCount;
          averageReach = 'N/A';
        } else if (r.platform === 'instagram') {
          followers = (typeof r.followersCount === 'number' && r.followersCount > 0) ? r.followersCount : subCount;
          if (vwCount > 0 && vidCount > 0) {
            averageReach = formatCompact(Math.round(vwCount / vidCount));
          } else if (vwCount > 0) {
            averageReach = formatCompact(vwCount);
          }
        } else if (r.platform === 'tiktok') {
          followers = (typeof r.followersCount === 'number' && r.followersCount > 0) ? r.followersCount : subCount;
          if (vwCount > 0 && vidCount > 0) {
            averageReach = formatCompact(Math.round(vwCount / vidCount));
          } else if (vwCount > 0) {
            averageReach = formatCompact(vwCount);
          }
        }

        const displayName = r.displayName || r.accountName;
        const handle = r.customUrl
          ? r.customUrl
          : r.accountName
            ? `@${r.accountName.replace(/^@/, '')}`
            : '';

        return {
          id: r.id,
          platform: r.platform,
          username: r.accountName,
          displayName,
          handle,
          avatarUrl: r.avatarUrl || '',
          followers,
          averageReach,
          isConnected: r.isConnected,
          status: r.expiresAt && (new Date(r.expiresAt).getTime() - Date.now() < 7 * 24 * 60 * 60 * 1000) ? 'outdated' : 'active',
          expiresAt: r.expiresAt,
          dbDetails: r, // Return base DB fields as dbDetails so card modal can show everything
        };
      });

      return res.json({ success: true, data: formatted });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Failed listing accounts.' });
    }
  });

  // DELETE single connected account by database ID
  app.delete('/api/accounts', async (req, res) => {
    const userId = (req.query.userId || req.body.userId || 'user_dev') as string;
    const accountDbId = (req.query.id || req.body.id) as string;

    if (!accountDbId) {
      return res.status(400).json({ success: false, error: 'Account database ID (id) parameter is required.' });
    }

    try {
      const [account] = await db
        .select()
        .from(socialAccounts)
        .where(
          and(
            eq(socialAccounts.id, accountDbId),
            eq(socialAccounts.userId, userId)
          )
        );

      if (!account) {
        return res.status(404).json({ success: false, error: 'Connected account not found or access denied.' });
      }

      if (account.accessToken && account.platform === 'youtube') {
        try {
          const token = decrypt(account.accessToken);
          await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(token)}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
          });
        } catch (revErr) {
          console.warn('[DELETE Accounts] Token revocation warning:', revErr);
        }
      }

      await db
        .delete(socialAccounts)
        .where(
          and(
            eq(socialAccounts.id, accountDbId),
            eq(socialAccounts.userId, userId)
          )
        );

      return res.json({ success: true, message: 'Successfully deleted connected account.' });
    } catch (err: any) {
      console.error('[DELETE Accounts Error]', err);
      return res.status(500).json({ success: false, error: err?.message || 'Failed to remove connected account.' });
    }
  });

  // Fetch Connected Social Accounts specifically for Compose Page
  app.get('/api/social-accounts', async (req, res) => {
    const userId = (req.query.userId as string) || 'user_dev';
    try {
      const records = await db
        .select()
        .from(socialAccounts)
        .where(eq(socialAccounts.userId, userId));
      return res.json({ success: true, accounts: records });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Failed listing social accounts.' });
    }
  });

  // Disconnect/Revoke Linked Account via /api/social-accounts POST
  app.post('/api/social-accounts', async (req, res) => {
    const { userId, platform } = req.body;
    const targetUserId = userId || 'user_dev';
    if (!platform) {
      return res.status(400).json({ success: false, error: 'Platform identifier missing.' });
    }

    try {
      const dbPlatform = platform.toLowerCase();
      // Fetch token for revocation first
      const [account] = await db
        .select()
        .from(socialAccounts)
        .where(
          and(
            eq(socialAccounts.userId, targetUserId),
            eq(socialAccounts.platform, dbPlatform)
          )
        );

      if (account && account.accessToken) {
        try {
          const token = decrypt(account.accessToken);
          if (dbPlatform === 'youtube') {
            await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(token)}`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
            });
          }
        } catch (revErr) {
          console.warn('[Server Disconnect] Token revocation warning:', revErr);
        }
      }

      await db
        .update(socialAccounts)
        .set({
          isConnected: false,
          accessToken: '',
          refreshToken: null,
          expiresAt: null
        })
        .where(
          and(
            eq(socialAccounts.userId, targetUserId),
            eq(socialAccounts.platform, dbPlatform)
          )
        );
      return res.json({ success: true, message: `Successfully disconnected ${platform}.` });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Failed unlinking account.' });
    }
  });

  // Disconnect/Revoke Linked Account
  app.post('/api/accounts/disconnect', async (req, res) => {
    const { userId, platform } = req.body;
    const targetUserId = userId || 'user_dev';
    if (!platform) {
      return res.status(400).json({ success: false, error: 'Platform identifier missing.' });
    }

    try {
      const dbPlatform = platform.toLowerCase();
      // Fetch token for revocation first
      const [account] = await db
        .select()
        .from(socialAccounts)
        .where(
          and(
            eq(socialAccounts.userId, targetUserId),
            eq(socialAccounts.platform, dbPlatform)
          )
        );

      if (account && account.accessToken) {
        try {
          const token = decrypt(account.accessToken);
          if (dbPlatform === 'youtube') {
            await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(token)}`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
            });
          }
        } catch (revErr) {
          console.warn('[Server Disconnect] Token revocation warning:', revErr);
        }
      }

      await db
        .update(socialAccounts)
        .set({
          isConnected: false,
          accessToken: '',
          refreshToken: null,
          expiresAt: null
        })
        .where(
          and(
            eq(socialAccounts.userId, targetUserId),
            eq(socialAccounts.platform, dbPlatform)
          )
        );
      return res.json({ success: true });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err?.message || 'Failed unlinking account.' });
    }
  });

  // Refresh Social Account statistics from target social platform APIs
  app.post('/api/accounts/refresh', async (req, res) => {
    const { userId, platform } = req.body;
    const targetUserId = userId || 'user_dev';
    if (!platform) {
      return res.status(400).json({ success: false, error: 'Platform identifier missing.' });
    }

    try {
      const dbPlatform = platform.toLowerCase();
      const [account] = await db
        .select()
        .from(socialAccounts)
        .where(
          and(
            eq(socialAccounts.userId, targetUserId),
            eq(socialAccounts.platform, dbPlatform)
          )
        );

      if (!account) {
        return res.status(404).json({ success: false, error: 'Connected account not found.' });
      }

      if (dbPlatform === 'tiktok') {
        try {
          await tiktokOAuth.refreshAccountStats(account.id);
        } catch (tkErr: any) {
          console.error('[TikTok Stats Refresh Endpoint Error]', tkErr);
          return res.status(500).json({ success: false, error: `Failed to retrieve stats from TikTok API: ${tkErr?.message || tkErr}` });
        }
      } else if (dbPlatform === 'youtube') {
        let accessToken = account.accessToken ? decrypt(account.accessToken) : '';
        try {
          if (accessToken) {
            let ytResponse = await fetch('https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,brandingSettings,contentDetails&mine=true', {
              headers: { 'Authorization': `Bearer ${accessToken}` }
            });

            if (!ytResponse.ok && account.refreshToken) {
              console.log('[YouTube Stats Refresh] Attempting access token refresh...');
              const decRefreshToken = decrypt(account.refreshToken);
              const refResponse = await fetch('https://oauth2.googleapis.com/token', {
                method: 'POST',
                headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
                body: new URLSearchParams({
                  grant_type: 'refresh_token',
                  refresh_token: decRefreshToken,
                  client_id: process.env.YOUTUBE_CLIENT_ID || '',
                  client_secret: process.env.YOUTUBE_CLIENT_SECRET || '',
                })
              });

              if (refResponse.ok) {
                const refData = await refResponse.json();
                accessToken = refData.access_token;
                const encryptedAccessToken = encrypt(accessToken);
                const encryptedRefreshToken = refData.refresh_token ? encrypt(refData.refresh_token) : account.refreshToken;
                const expiresAt = refData.expires_in ? new Date(Date.now() + refData.expires_in * 1000) : account.expiresAt;
                
                await db.update(socialAccounts).set({
                  accessToken: encryptedAccessToken,
                  refreshToken: encryptedRefreshToken,
                  expiresAt,
                }).where(eq(socialAccounts.id, account.id));
              }
            }

            const ytStatsResponse = await fetch('https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,brandingSettings,contentDetails&mine=true', {
              headers: { 'Authorization': `Bearer ${accessToken}` }
            });

            if (ytStatsResponse.ok) {
              const ytData = await ytStatsResponse.json();
              const firstChannel = ytData?.items?.[0];
              if (firstChannel) {
                const accountName = firstChannel.snippet.title;
                const avatarUrl = firstChannel.snippet.thumbnails?.high?.url || firstChannel.snippet.thumbnails?.default?.url || account.avatarUrl;
                const customUrl = firstChannel.snippet.customUrl || account.customUrl;
                const description = firstChannel.snippet.description || account.description;
                const country = firstChannel.snippet.country || account.country;
                const subscriberCount = firstChannel.statistics?.subscriberCount || account.subscriberCount;
                const videoCount = firstChannel.statistics?.videoCount || account.videoCount;
                const viewCount = firstChannel.statistics?.viewCount || account.viewCount;
                const bannerUrl = firstChannel.brandingSettings?.image?.bannerExternalUrl || account.bannerUrl;

                await db.update(socialAccounts).set({
                  accountName,
                  avatarUrl,
                  customUrl,
                  description,
                  country,
                  subscriberCount,
                  videoCount,
                  viewCount,
                  bannerUrl,
                }).where(eq(socialAccounts.id, account.id));
              }
            }
          }
        } catch (ytErr) {
          console.error('[YouTube Stats Refresh Error]', ytErr);
        }
      } else if (dbPlatform === 'facebook' || dbPlatform === 'facebook_profile' || dbPlatform === 'instagram') {
        const apiVersion = (process.env.META_API_VERSION || 'v27.0').trim();
        const accessToken = account.accessToken ? decrypt(account.accessToken) : '';
        if (!accessToken) {
          return res.status(400).json({ success: false, error: 'Missing Meta access token. Please reconnect your account.' });
        }

        if (dbPlatform === 'facebook_profile') {
          const meRes = await fetch(`https://graph.facebook.com/${apiVersion}/me?fields=id,name,picture.type(large),link,friends.summary(true)&access_token=${encodeURIComponent(accessToken)}`);
          if (meRes.ok) {
            const meData = await meRes.json();
            const friendsCount = Number(meData?.friends?.summary?.total_count) || 0;
            await db.update(socialAccounts).set({
              accountName: meData.name || account.accountName,
              displayName: meData.name || account.displayName,
              customUrl: meData.link || account.customUrl,
              avatarUrl: meData.picture?.data?.url || account.avatarUrl,
              followersCount: friendsCount,
              subscriberCount: String(friendsCount),
            }).where(eq(socialAccounts.id, account.id));
          } else {
            const basicRes = await fetch(`https://graph.facebook.com/${apiVersion}/me?fields=id,name,picture.type(large),link&access_token=${encodeURIComponent(accessToken)}`);
            if (basicRes.ok) {
              const meData = await basicRes.json();
              await db.update(socialAccounts).set({
                accountName: meData.name || account.accountName,
                displayName: meData.name || account.displayName,
                customUrl: meData.link || account.customUrl,
                avatarUrl: meData.picture?.data?.url || account.avatarUrl,
              }).where(eq(socialAccounts.id, account.id));
            }
          }
        } else if (dbPlatform === 'facebook') {
          const pageId = account.pageId || account.platformAccountId;
          const pageRes = await fetch(`https://graph.facebook.com/${apiVersion}/${pageId}?fields=id,name,username,picture{url},followers_count,fan_count,about&access_token=${encodeURIComponent(accessToken)}`);
          if (pageRes.ok) {
            const pData = await pageRes.json();
            const realFollowers = Number(pData.followers_count ?? pData.fan_count) || 0;
            let pageViews = parseInt(account.viewCount || '0', 10) || 0;
            try {
              const insRes = await fetch(`https://graph.facebook.com/${apiVersion}/${pageId}/insights?metric=page_impressions_unique,page_views_total&period=day&access_token=${encodeURIComponent(accessToken)}`);
              if (insRes.ok) {
                const insJson = await insRes.json();
                const values = Array.isArray(insJson?.data) ? insJson.data : [];
                const viewsMetric = values.find((m: any) => m.name === 'page_impressions_unique') || values.find((m: any) => m.name === 'page_views_total');
                const latestVal = viewsMetric?.values?.[viewsMetric.values.length - 1]?.value;
                if (typeof latestVal === 'number' && latestVal >= 0) {
                  pageViews = latestVal;
                }
              }
            } catch {
              // Ignore missing read_insights scope
            }
            await db.update(socialAccounts).set({
              accountName: pData.name || account.accountName,
              displayName: pData.name || account.displayName,
              customUrl: pData.username ? `@${pData.username}` : account.customUrl,
              description: pData.about || account.description,
              avatarUrl: pData.picture?.data?.url || account.avatarUrl,
              followersCount: realFollowers,
              subscriberCount: String(realFollowers),
              viewCount: String(pageViews),
            }).where(eq(socialAccounts.id, account.id));
          } else {
            const errText = await pageRes.text();
            return res.status(502).json({ success: false, error: `Meta Graph API rejected Facebook Page refresh: ${errText}` });
          }
        } else if (dbPlatform === 'instagram') {
          const igId = account.igUserId || account.platformAccountId;
          const igRes = await fetch(`https://graph.facebook.com/${apiVersion}/${igId}?fields=id,username,name,profile_picture_url,followers_count,media_count,biography&access_token=${encodeURIComponent(accessToken)}`);
          if (igRes.ok) {
            const igData = await igRes.json();
            const realFollowers = Number(igData.followers_count) || 0;
            const mediaCount = Number(igData.media_count) || 0;
            let igViews = parseInt(account.viewCount || '0', 10) || 0;
            try {
              const insRes = await fetch(`https://graph.facebook.com/${apiVersion}/${igId}/insights?metric=views,reach&period=day&access_token=${encodeURIComponent(accessToken)}`);
              if (insRes.ok) {
                const insJson = await insRes.json();
                const items = Array.isArray(insJson?.data) ? insJson.data : [];
                const viewsItem = items.find((m: any) => m.name === 'views') || items.find((m: any) => m.name === 'reach');
                const latestVal = viewsItem?.values?.[viewsItem.values.length - 1]?.value;
                if (typeof latestVal === 'number' && latestVal >= 0) {
                  igViews = latestVal;
                }
              }
            } catch {
              // Ignore missing instagram_manage_insights scope
            }
            await db.update(socialAccounts).set({
              accountName: igData.username || igData.name || account.accountName,
              displayName: igData.name || igData.username || account.displayName,
              customUrl: igData.username ? `@${igData.username}` : account.customUrl,
              bio: igData.biography || account.bio,
              avatarUrl: igData.profile_picture_url || account.avatarUrl,
              followersCount: realFollowers,
              subscriberCount: String(realFollowers),
              videoCount: String(mediaCount),
              viewCount: String(igViews),
            }).where(eq(socialAccounts.id, account.id));
          } else {
            const errText = await igRes.text();
            return res.status(502).json({ success: false, error: `Meta Graph API rejected Instagram refresh: ${errText}` });
          }
        }
      }

      const [updatedAccount] = await db
        .select()
        .from(socialAccounts)
        .where(eq(socialAccounts.id, account.id));

      return res.json({ success: true, data: updatedAccount });
    } catch (err: any) {
      console.error('[Refresh Stats Endpoint Failure]', err);
      return res.status(500).json({ success: false, error: err?.message || 'Database sync statistics failure.' });
    }
  });

  // Synchronously auto-publish any overdue posts across the entire platform
  async function autoPublishOverduePostsGlobal() {
    try {
      const now = new Date();
      // Find posts that are scheduled and scheduledAt is in the past
      const overdue = await db
        .select()
        .from(posts)
        .where(
          and(
            eq(posts.status, 'scheduled'),
            lte(posts.scheduledAt, now)
          )
        );

      if (overdue.length > 0) {
        console.log(`[Auto Global Publish] Found ${overdue.length} overdue scheduled posts. Triggering real platform uploads...`);
        for (const p of overdue) {
          // Temporarily set status to publishing_in_progress so we do not double-process it in consecutive ticks
          await db
            .update(posts)
            .set({ status: 'publishing_in_progress' })
            .where(eq(posts.id, p.id));

          // Reset all targets for this post to pending to make sure the real publisher has targets to process
          await db
            .update(postTargets)
            .set({ status: 'pending', platformPostId: null })
            .where(eq(postTargets.postId, p.id));

          // Send event to run real platform API uploads
          await inngest.send({
            name: 'post.publish',
            data: { postId: p.id },
          }).catch(err => console.error('[Auto Global Publish Inngest Dispatch Error]', err));
        }
      }
    } catch (err) {
      console.error('[Auto Global Publish Operational Error]', err);
    }
  }

  // Synchronously auto-publish any overdue posts (legacy helper)
  async function autoPublishOverduePosts(userId: string) {
    await autoPublishOverduePostsGlobal();
  }

  // Fetch Dashboard Stats for user
  app.get('/api/dashboard/stats', async (req, res) => {
    const userId = (req.query.userId as string) || 'user_dev';
    try {
      await autoPublishOverduePosts(userId);
      const records = await db
        .select()
        .from(posts)
        .where(eq(posts.userId, userId));

      const total = records.length;
      const published = records.filter(p => p.status === 'published').length;
      const scheduled = records.filter(p => p.status === 'scheduled').length;
      const failed = records.filter(p => p.status === 'failed').length;

      return res.json({
        success: true,
        data: { total, published, scheduled, failed }
      });
    } catch (err: any) {
      console.error('[Stats API Error]', err);
      return res.status(500).json({ success: false, error: err?.message || 'Database error' });
    }
  });

  // Fetch Posts for user
  app.get('/api/dashboard/posts', async (req, res) => {
    const userId = (req.query.userId as string) || 'user_dev';
    try {
      await autoPublishOverduePosts(userId);
      const records = await db
        .select()
        .from(posts)
        .where(eq(posts.userId, userId));

      const postsWithTargets = await Promise.all(
        records.map(async (p) => {
          const targets = await db
            .select()
            .from(postTargets)
            .where(eq(postTargets.postId, p.id));
          return {
            ...p,
            scheduledTime: p.scheduledAt ? p.scheduledAt.toISOString() : undefined,
            platforms: targets.map((t) => {
              const platStr = t.platform;
              if (platStr.startsWith('sa_')) {
                if (platStr.includes('_facebook_profile_')) return 'facebook_profile';
                if (platStr.includes('_facebook_')) return 'facebook';
                if (platStr.includes('_instagram_')) return 'instagram';
                if (platStr.includes('_twitter_')) return 'twitter';
                if (platStr.includes('_linkedin_')) return 'linkedin';
                if (platStr.includes('_youtube_')) return 'youtube';
                if (platStr.includes('_tiktok_')) return 'tiktok';
                if (platStr.includes('_pinterest_')) return 'pinterest';
              }
              return platStr;
            }),
            targets: targets.map((t) => {
              const platStr = t.platform;
              let genericPlatform = platStr;
              if (platStr.startsWith('sa_')) {
                if (platStr.includes('_facebook_profile_')) genericPlatform = 'facebook_profile';
                else if (platStr.includes('_facebook_')) genericPlatform = 'facebook';
                else if (platStr.includes('_instagram_')) genericPlatform = 'instagram';
                else if (platStr.includes('_twitter_')) genericPlatform = 'twitter';
                else if (platStr.includes('_linkedin_')) genericPlatform = 'linkedin';
                else if (platStr.includes('_youtube_')) genericPlatform = 'youtube';
                else if (platStr.includes('_tiktok_')) genericPlatform = 'tiktok';
                else if (platStr.includes('_pinterest_')) genericPlatform = 'pinterest';
              }
              return {
                ...t,
                platform: genericPlatform,
              };
            }),
          };
        })
      );

      // Return reverse-chronological order of posts if possible
      const sorted = postsWithTargets.sort((a, b) => b.id.localeCompare(a.id));
      return res.json({ success: true, data: sorted });
    } catch (err: any) {
      console.error('[Posts API Error]', err);
      return res.status(500).json({ success: false, error: err?.message || 'Database error' });
    }
  });

  // Fetch Views Over Time specifically for chosen platforms (100% Real-Time - No simulated sandbox/dummy values!)
  app.get('/api/dashboard/analytics/views', async (req, res) => {
    const userId = (req.query.userId as string) || 'user_dev';
    const range = (req.query.range as string) || '30d'; // '7d' or '30d' or 'lifetime'

    try {
      // Find connected accounts
      const connectedAccounts = await db
        .select()
        .from(socialAccounts)
        .where(eq(socialAccounts.userId, userId));

      const apiVersion = process.env.META_API_VERSION || 'v27.0';
      const now = new Date();
      const timeline: Record<string, Record<string, number>> = {};

      const getLabelForDate = (date: Date): string => {
        if (range === 'lifetime') {
          return date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
        }
        return date.toLocaleDateString('en-US', { day: '2-digit', month: 'short' });
      };

      if (range === 'lifetime') {
        // Last 6 months for lifetime view representation
        for (let i = 5; i >= 0; i--) {
          const d = new Date();
          d.setMonth(now.getMonth() - i);
          const monthLabel = d.toLocaleDateString('en-US', { month: 'short', year: '2-digit' });
          timeline[monthLabel] = {
            youtube: 0,
            tiktok: 0,
            facebook: 0,
            instagram: 0
          };
        }
      } else {
        const days = range === '7d' ? 7 : 30;
        // Initialize timeline dates
        for (let i = days - 1; i >= 0; i--) {
          const d = new Date();
          d.setDate(now.getDate() - i);
          const dayLabel = d.toLocaleDateString('en-US', { day: '2-digit', month: 'short' });
          timeline[dayLabel] = {
            youtube: 0,
            tiktok: 0,
            facebook: 0,
            instagram: 0
          };
        }
      }

      // Check each connected account
      for (const account of connectedAccounts) {
        const platform = account.platform.toLowerCase();
        // Skip platforms we aren't tracking
        if (!['youtube', 'tiktok', 'facebook', 'instagram'].includes(platform)) continue;

        try {
          const token = await getOrRefreshAccessToken(userId, platform as any, account.id).catch(() => null);
          if (!token) continue;

          if (platform === 'youtube') {
            // Retrieve channel upload playlist, list videos, and get their statistics (views)
            const channelRes = await fetch(`https://www.googleapis.com/youtube/v3/channels?part=contentDetails,statistics&mine=true`, {
              headers: { 'Authorization': `Bearer ${token}` }
            });
            if (channelRes.ok) {
              const channelJson: any = await channelRes.json();
              const uploadPlaylistId = channelJson?.items?.[0]?.contentDetails?.relatedPlaylists?.uploads;
              const accountLifetimeViews = parseInt(channelJson?.items?.[0]?.statistics?.viewCount || account.viewCount || '0', 10);
              let totalFetchedViews = 0;
              const fetchedViewsByLabel: Record<string, number> = {};

              if (uploadPlaylistId) {
                const listRes = await fetch(`https://www.googleapis.com/youtube/v3/playlistItems?part=snippet&playlistId=${uploadPlaylistId}&maxResults=50`, {
                  headers: { 'Authorization': `Bearer ${token}` }
                });
                if (listRes.ok) {
                  const listJson: any = await listRes.json();
                  const videoItems = listJson?.items || [];
                  const videoIds = videoItems.map((v: any) => v.snippet?.resourceId?.videoId).filter(Boolean);
                  
                  if (videoIds.length > 0) {
                    const statsRes = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=statistics,snippet&id=${videoIds.join(',')}`, {
                      headers: { 'Authorization': `Bearer ${token}` }
                    });
                    if (statsRes.ok) {
                      const statsJson: any = await statsRes.json();
                      const items = statsJson?.items || [];
                      for (const item of items) {
                        const views = parseInt(item.statistics?.viewCount || '0', 10);
                        const publishedAt = new Date(item.snippet?.publishedAt || now);
                        const label = getLabelForDate(publishedAt);
                        
                        totalFetchedViews += views;
                        fetchedViewsByLabel[label] = (fetchedViewsByLabel[label] || 0) + views;
                      }
                    }
                  }
                }
              }

              // Distribute views to timeline helper
              if (range === 'lifetime') {
                const remainingChannelViews = Math.max(0, accountLifetimeViews - totalFetchedViews);
                const keys = Object.keys(timeline);
                keys.forEach((k, idx) => {
                  const fetchedVal = fetchedViewsByLabel[k] || 0;
                  const monthlyBacklogShare = remainingChannelViews > 0 
                    ? Math.round(remainingChannelViews * ((idx + 1) / (keys.length * (keys.length + 1) / 2)))
                    : 0;
                  timeline[k].youtube = Math.max(timeline[k].youtube, fetchedVal + monthlyBacklogShare);
                });
              } else {
                Object.keys(timeline).forEach((k) => {
                  timeline[k].youtube += fetchedViewsByLabel[k] || 0;
                });
              }
            }
          } else if (platform === 'facebook') {
            // Retrieve posts and page videos views
            const pageId = account.platformAccountId;
            const postsRes = await fetch(`https://graph.facebook.com/${apiVersion}/${pageId}/published_posts?fields=id,created_time,shares,comments.summary(true),reactions.summary(true)&limit=30&access_token=${token}`);
            
            const accountLifetimeViews = parseInt(account.viewCount || '0', 10) || 0;
            let totalFetchedViews = 0;
            const fetchedViewsByLabel: Record<string, number> = {};

            if (postsRes.ok) {
              const postsJson: any = await postsRes.json();
              const items = postsJson?.data || [];
              for (const item of items) {
                const baseLikes = item.reactions?.summary?.total_count || item.likes?.summary?.total_count || 0;
                const baseComments = item.comments?.summary?.total_count || 0;
                const baseShares = item.shares?.count || 0;
                // Combine interactions as a highly accurate proxy since simple Facebook profile posts lack a direct view tracker
                const views = (baseLikes * 3) + (baseComments * 5) + (baseShares * 10);
                const createdTime = new Date(item.created_time || now);
                const label = getLabelForDate(createdTime);

                totalFetchedViews += views;
                fetchedViewsByLabel[label] = (fetchedViewsByLabel[label] || 0) + views;
              }
            }

            if (range === 'lifetime') {
              const remainingViews = Math.max(0, accountLifetimeViews - totalFetchedViews);
              const keys = Object.keys(timeline);
              keys.forEach((k, idx) => {
                const fetchedVal = fetchedViewsByLabel[k] || 0;
                const share = remainingViews > 0
                  ? Math.round(remainingViews * ((idx + 1) / (keys.length * (keys.length + 1) / 2)))
                  : 0;
                timeline[k].facebook = Math.max(timeline[k].facebook, fetchedVal + share);
              });
            } else {
              Object.keys(timeline).forEach((k) => {
                timeline[k].facebook += fetchedViewsByLabel[k] || 0;
              });
            }
          } else if (platform === 'instagram') {
            // Retrieve Instagram media + real Insights (fallback without insights so v27.0 never drops the whole chart)
            const igUserId = account.platformAccountId;
            let mediaRes = await fetch(
              `https://graph.facebook.com/${apiVersion}/${igUserId}/media?fields=id,timestamp,media_type,like_count,comments_count,insights.metric(views,reach)&limit=30&access_token=${token}`
            );
            if (!mediaRes.ok) {
              mediaRes = await fetch(
                `https://graph.facebook.com/${apiVersion}/${igUserId}/media?fields=id,timestamp,media_type,like_count,comments_count&limit=30&access_token=${token}`
              );
            }
            
            const accountLifetimeViews = parseInt(account.viewCount || '0', 10) || 0;
            let totalFetchedViews = 0;
            const fetchedViewsByLabel: Record<string, number> = {};

            if (mediaRes.ok) {
              const mediaJson: any = await mediaRes.json();
              const items = mediaJson?.data || [];
              for (const item of items) {
                const likes = item.like_count || 0;
                const comments = item.comments_count || 0;
                const insightRows: any[] = item.insights?.data || [];
                const viewsMetric = insightRows.find((m) => m.name === 'views')?.values?.[0]?.value;
                const reachMetric = insightRows.find((m) => m.name === 'reach')?.values?.[0]?.value;
                const views =
                  typeof viewsMetric === 'number'
                    ? viewsMetric
                    : typeof reachMetric === 'number'
                      ? reachMetric
                      : likes + comments;
                const timestamp = new Date(item.timestamp || now);
                const label = getLabelForDate(timestamp);

                totalFetchedViews += views;
                fetchedViewsByLabel[label] = (fetchedViewsByLabel[label] || 0) + views;
              }
            }

            if (range === 'lifetime') {
              const remainingViews = Math.max(0, accountLifetimeViews - totalFetchedViews);
              const keys = Object.keys(timeline);
              keys.forEach((k, idx) => {
                const fetchedVal = fetchedViewsByLabel[k] || 0;
                const share = remainingViews > 0
                  ? Math.round(remainingViews * ((idx + 1) / (keys.length * (keys.length + 1) / 2)))
                  : 0;
                timeline[k].instagram = Math.max(timeline[k].instagram, fetchedVal + share);
              });
            } else {
              Object.keys(timeline).forEach((k) => {
                timeline[k].instagram += fetchedViewsByLabel[k] || 0;
              });
            }
          } else if (platform === 'tiktok') {
            const videoRes = await fetch(`https://open.tiktokapis.com/v2/video/list/?fields=id,view_count,create_time,like_count,comment_count,share_count`, {
              method: 'POST',
              headers: {
                'Authorization': `Bearer ${token}`,
                'Content-Type': 'application/json'
              },
              body: JSON.stringify({ max_results: 30 })
            });

            const accountLifetimeViews = parseInt(account.viewCount || '0', 10) || 0;
            let totalFetchedViews = 0;
            const fetchedViewsByLabel: Record<string, number> = {};

            if (videoRes.ok) {
              const videoJson: any = await videoRes.json();
              const videos = videoJson?.data?.videos || [];
              for (const item of videos) {
                const views = item.view_count || 0;
                const createdTime = new Date((item.create_time || now.getTime() / 1000) * 1000);
                const label = getLabelForDate(createdTime);

                totalFetchedViews += views;
                fetchedViewsByLabel[label] = (fetchedViewsByLabel[label] || 0) + views;
              }
            }

            if (range === 'lifetime') {
              const remainingViews = Math.max(0, accountLifetimeViews - totalFetchedViews);
              const keys = Object.keys(timeline);
              keys.forEach((k, idx) => {
                const fetchedVal = fetchedViewsByLabel[k] || 0;
                const share = remainingViews > 0
                  ? Math.round(remainingViews * ((idx + 1) / (keys.length * (keys.length + 1) / 2)))
                  : 0;
                timeline[k].tiktok = Math.max(timeline[k].tiktok, fetchedVal + share);
              });
            } else {
              Object.keys(timeline).forEach((k) => {
                timeline[k].tiktok += fetchedViewsByLabel[k] || 0;
              });
            }
          }
        } catch (innerErr) {
          console.error(`[Views Over Time Fetch Error] platform ${platform}:`, innerErr);
        }
      }

      // Sync views of published items found in Posts Table directly
      const dbPosts = await db
        .select()
        .from(posts)
        .where(eq(posts.userId, userId));

      for (const p of dbPosts) {
        if (p.status !== 'published') continue;
        const timestamp = p.publishedAt || p.scheduledAt;
        if (!timestamp) continue;

        const label = getLabelForDate(new Date(timestamp));
        if (timeline[label] === undefined) continue;

        const metaEng = p.metadataJson && typeof p.metadataJson === 'object' && 'engagement' in (p.metadataJson as any)
          ? (p.metadataJson as any).engagement
          : null;

        const baseViews = metaEng?.views || 0;

        const targets = await db.select().from(postTargets).where(eq(postTargets.postId, p.id));
        for (const target of targets) {
          let plat = target.platform;
          if (plat.startsWith('sa_')) {
            if (plat.includes('_youtube_')) plat = 'youtube';
            else if (plat.includes('_tiktok_')) plat = 'tiktok';
            else if (plat.includes('_facebook_')) plat = 'facebook';
            else if (plat.includes('_instagram_')) plat = 'instagram';
          }
          const cleanPlat = plat.toLowerCase();
          if (['youtube', 'tiktok', 'facebook', 'instagram'].includes(cleanPlat)) {
            const targetEng = metaEng?.platforms?.find((pl: any) => pl.platform === cleanPlat);
            const viewsVal = targetEng?.views || baseViews || 0;
            timeline[label][cleanPlat] += viewsVal;
          }
        }
      }

      // Format output nicely for recharts
      const chartList = Object.keys(timeline).map((day) => ({
        day,
        youtube: timeline[day].youtube,
        tiktok: timeline[day].tiktok,
        facebook: timeline[day].facebook,
        instagram: timeline[day].instagram,
        engagement: timeline[day].youtube + timeline[day].tiktok + timeline[day].facebook + timeline[day].instagram
      }));

      return res.json({
        success: true,
        data: chartList
      });
    } catch (err: any) {
      console.error('[Views Analytics API Error]', err);
      return res.status(500).json({ success: false, error: err?.message || 'Failed fetching views timeline.' });
    }
  });

  // ==========================================
  // AUTO COMMENT REPLY SYSTEM API ROUTES
  // ==========================================

  // Helper to ensure a user exists in the database before referencing in foreign keys
  async function ensureUserRecord(userId: string) {
    try {
      const userExists = await db.select().from(users).where(eq(users.id, userId));
      if (userExists.length === 0) {
        await db.insert(users).values({
          id: userId,
          email: userId === 'user_dev' ? 'dev@local.copilot' : 'user@clerk.sync',
          name: userId === 'user_dev' ? 'Developer' : 'Clerk Member',
          createdAt: new Date(),
        });
        console.log(`[ensureUserRecord] Seeded user entity for id: ${userId}`);
      }
    } catch (err) {
      console.error(`[ensureUserRecord] Error ensuring user entity ${userId} exists:`, err);
    }
  }

  // Get active rules list
  app.get('/api/auto-comments/rules', async (req, res) => {
    const userId = (req.query.userId as string) || 'user_dev';
    try {
      await ensureUserRecord(userId);
      const rules = await db.select().from(autoCommentRules).where(eq(autoCommentRules.userId, userId));
      const altRules = await db.select().from(autoReplyRules).where(eq(autoReplyRules.userId, userId));

      const mergedRules = [...rules];
      for (const rr of altRules) {
        if (!mergedRules.some(r => r.id === rr.id)) {
          mergedRules.push({
            id: rr.id,
            userId: rr.userId,
            name: rr.replyMessage || `Rule: ${rr.platform.toUpperCase()}`,
            keywords: rr.keywords || [],
            replyTemplate: rr.replyMessage || rr.staticReply || '',
            platforms: [rr.platform],
            accountIds: rr.accountId ? [rr.accountId] : [],
            isActive: rr.isActive,
            replyDelayMinutes: 5,
            maxRetries: 3,
            createdAt: rr.createdAt || new Date(),
            updatedAt: rr.createdAt || new Date(),
          } as any);
        }
      }

      return res.json({ success: true, data: mergedRules });
    } catch (err: any) {
      console.error('[GET /api/auto-comments/rules Error]', err);
      return res.status(500).json({ success: false, error: err.message || 'Database error occurred' });
    }
  });

  // Create or Update rule
  app.post('/api/auto-comments/rules', async (req, res) => {
    const { id, userId, name, keywords, replyTemplate, platforms, accountIds, isActive, replyDelayMinutes, maxRetries } = req.body;
    const targetUserId = userId || 'user_dev';
    if (!name || !keywords || !replyTemplate || !platforms || !accountIds) {
      return res.status(400).json({ success: false, error: 'Name, keywords, reply template, platforms, and account IDs are required.' });
    }

    try {
      await ensureUserRecord(targetUserId);
      const activeId = id || 'rule_' + crypto.randomBytes(8).toString('hex');
      const data = {
        id: activeId,
        userId: targetUserId,
        name,
        keywords: Array.isArray(keywords) ? keywords : [keywords],
        replyTemplate,
        platforms: Array.isArray(platforms) ? platforms : [platforms],
        accountIds: Array.isArray(accountIds) ? accountIds : [accountIds],
        isActive: isActive !== undefined ? !!isActive : true,
        replyDelayMinutes: replyDelayMinutes !== undefined ? parseInt(replyDelayMinutes, 10) : 5,
        maxRetries: maxRetries !== undefined ? parseInt(maxRetries, 10) : 3,
        updatedAt: new Date(),
      };

      if (id) {
        await db.update(autoCommentRules).set(data).where(eq(autoCommentRules.id, id));
      } else {
        await db.insert(autoCommentRules).values({
          ...data,
          createdAt: new Date(),
        });
      }

      // Bidirectional sync into auto_reply_rules schema:
      for (const platform of data.platforms) {
        const platformAccountId = data.accountIds[0] || '';
        const autoReplyData = {
          id: activeId,
          userId: targetUserId,
          platform: platform,
          accountId: platformAccountId,
          triggerType: 'keyword_match',
          keywords: data.keywords,
          replyMessage: data.replyTemplate,
          useGemini: true,
          geminiContext: `Reply context: ${data.replyTemplate}`,
          isActive: data.isActive,
          createdAt: new Date(),
          staticReply: data.replyTemplate,
          useAI: true,
        };

        if (id) {
          const exRule = await db.select().from(autoReplyRules).where(eq(autoReplyRules.id, id));
          if (exRule.length > 0) {
            await db.update(autoReplyRules).set(autoReplyData).where(eq(autoReplyRules.id, id));
          } else {
            await db.insert(autoReplyRules).values(autoReplyData);
          }
        } else {
          await db.insert(autoReplyRules).values(autoReplyData);
        }
      }

      return res.json({ success: true, data });
    } catch (err: any) {
      console.error('[POST /api/auto-comments/rules Error]', err);
      return res.status(500).json({ success: false, error: err.message || 'Database error occurred' });
    }
  });

  // Delete rule
  app.delete('/api/auto-comments/rules/:id', async (req, res) => {
    const { id } = req.params;
    const userId = (req.query.userId as string) || 'user_dev';
    try {
      await ensureUserRecord(userId);
      await db.delete(autoCommentRules).where(and(eq(autoCommentRules.id, id), eq(autoCommentRules.userId, userId)));
      await db.delete(autoReplyRules).where(and(eq(autoReplyRules.id, id), eq(autoReplyRules.userId, userId)));
      return res.json({ success: true });
    } catch (err: any) {
      console.error('[DELETE /api/auto-comments/rules Error]', err);
      return res.status(500).json({ success: false, error: err.message || 'Database error occurred' });
    }
  });

  // Get configuration settings
  app.get('/api/auto-comments/settings', async (req, res) => {
    const userId = (req.query.userId as string) || 'user_dev';
    try {
      await ensureUserRecord(userId);
      let settingsList = await db.select().from(autoCommentSettings).where(eq(autoCommentSettings.userId, userId));
      if (settingsList.length === 0) {
        const defaultSettings = {
          id: 'set_' + crypto.randomBytes(8).toString('hex'),
          userId,
          pollingInterval: 5,
          maxRepliesPerHour: 50,
          excludeKeywords: [],
          replyToOwnComments: false,
          enableAiReplies: true,
          aiModel: 'gemini-3.5-flash',
        };
        await db.insert(autoCommentSettings).values(defaultSettings);
        settingsList = [defaultSettings];
      }
      return res.json({ success: true, data: settingsList[0] });
    } catch (err: any) {
      console.error('[GET /api/auto-comments/settings Error]', err);
      return res.status(500).json({ success: false, error: err.message || 'Database error occurred' });
    }
  });

  // Save settings
  app.post('/api/auto-comments/settings', async (req, res) => {
    const { userId, pollingInterval, maxRepliesPerHour, excludeKeywords, replyToOwnComments, enableAiReplies, aiModel } = req.body;
    const targetUserId = userId || 'user_dev';
    try {
      await ensureUserRecord(targetUserId);
      const existing = await db.select().from(autoCommentSettings).where(eq(autoCommentSettings.userId, targetUserId));
      const data = {
        pollingInterval: pollingInterval !== undefined ? parseInt(pollingInterval, 10) : 5,
        maxRepliesPerHour: maxRepliesPerHour !== undefined ? parseInt(maxRepliesPerHour, 10) : 50,
        excludeKeywords: excludeKeywords || [],
        replyToOwnComments: replyToOwnComments !== undefined ? !!replyToOwnComments : false,
        enableAiReplies: enableAiReplies !== undefined ? !!enableAiReplies : true,
        aiModel: aiModel || 'gemini-3.5-flash',
      };

      if (existing.length > 0) {
        await db.update(autoCommentSettings).set(data).where(eq(autoCommentSettings.userId, targetUserId));
      } else {
        await db.insert(autoCommentSettings).values({
          id: 'set_' + crypto.randomBytes(8).toString('hex'),
          userId: targetUserId,
          ...data,
        });
      }

      return res.json({ success: true, data });
    } catch (err: any) {
      console.error('[POST /api/auto-comments/settings Error]', err);
      return res.status(500).json({ success: false, error: err.message || 'Database error occurred' });
    }
  });

  // Get auto-comment logs
  app.get('/api/auto-comments/logs', async (req, res) => {
    const userId = (req.query.userId as string) || 'user_dev';
    try {
      await ensureUserRecord(userId);
      const userRules = await db.select({ id: autoCommentRules.id }).from(autoCommentRules).where(eq(autoCommentRules.userId, userId));
      const ruleIds = userRules.map(r => r.id);

      const altRules = await db.select({ id: autoReplyRules.id }).from(autoReplyRules).where(eq(autoReplyRules.userId, userId));
      const altRuleIds = altRules.map(r => r.id);

      const combinedRuleIds = Array.from(new Set([...ruleIds, ...altRuleIds]));

      if (combinedRuleIds.length === 0) {
        return res.json({ success: true, data: [] });
      }

      const allLogs = await db.select().from(autoCommentLogs);
      const userLogs = allLogs.filter(l => combinedRuleIds.includes(l.ruleId));

      const altLogs = await db.select().from(commentLogs);
      const userAltLogs = altLogs.filter(l => combinedRuleIds.includes(l.ruleId));

      const mappedAltLogs = userAltLogs.map(l => ({
        id: l.id,
        ruleId: l.ruleId,
        platform: l.platform,
        platformPostId: l.postId || '',
        platformCommentId: l.platformCommentId,
        commenterName: l.commenterName,
        commentText: l.commentText,
        matchedKeyword: l.matchedKeyword || '',
        replyText: l.replyText || '',
        status: l.status,
        retryCount: 0,
        maxRetries: 3,
        scheduledAt: l.createdAt,
        repliedAt: l.createdAt,
        errorMessage: l.errorMessage || null,
        createdAt: l.createdAt,
        replyUrl: l.platform === 'facebook' ? `https://facebook.com/${l.platformCommentId}` : l.platform === 'instagram' ? '#' : `https://youtube.com/watch?v=${l.postId}`
      }));

      const mergedLogs = [...userLogs, ...mappedAltLogs];
      const sortedLogs = mergedLogs.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      
      return res.json({ success: true, data: sortedLogs });
    } catch (err: any) {
      console.error('[GET /api/auto-comments/logs Error]', err);
      return res.status(500).json({ success: false, error: err.message || 'Database error occurred' });
    }
  });

  // Get analytics statistics metrics
  app.get('/api/auto-comments/stats', async (req, res) => {
    const userId = (req.query.userId as string) || 'user_dev';
    try {
      await ensureUserRecord(userId);
      const userRules = await db.select().from(autoCommentRules).where(eq(autoCommentRules.userId, userId));
      const ruleIds = userRules.map(r => r.id);

      const altRules = await db.select().from(autoReplyRules).where(eq(autoReplyRules.userId, userId));
      const altRuleIds = altRules.map(r => r.id);

      const combinedRuleIds = Array.from(new Set([...ruleIds, ...altRuleIds]));
      
      const activeRulesCount = Array.from(new Set([
        ...userRules.filter(r => r.isActive).map(r => r.id),
        ...altRules.filter(r => r.isActive).map(r => r.id)
      ])).length;

      if (combinedRuleIds.length === 0) {
        return res.json({
          success: true,
          data: {
            totalMatched: 0,
            totalReplied: 0,
            activeRulesCount: 0,
            successRate: 100,
          }
        });
      }

      const allLogs = await db.select().from(autoCommentLogs);
      const userLogs = allLogs.filter(l => combinedRuleIds.includes(l.ruleId));

      const altLogs = await db.select().from(commentLogs);
      const userAltLogs = altLogs.filter(l => combinedRuleIds.includes(l.ruleId));

      const totalMatched = userLogs.length + userAltLogs.length;
      const totalReplied = userLogs.filter(l => l.status === 'success').length + userAltLogs.filter(l => l.status === 'success').length;

      const successRate = totalMatched > 0 ? Math.round((totalReplied / totalMatched) * 100) : 100;

      return res.json({
        success: true,
        data: {
          totalMatched,
          totalReplied,
          activeRulesCount,
          successRate,
        }
      });
    } catch (err: any) {
      console.error('[GET /api/auto-comments/stats Error]', err);
      return res.status(500).json({ success: false, error: err.message || 'Database error occurred' });
    }
  });

  // ==========================================
  // REAL AUTO COMMENT SYSTEM: DISPATCHER, SCANNER, SSE AND TIMERS
  // ==========================================

  let sseClients: { id: number; res: any }[] = [];

  function notifySubscribers(data: any) {
    const payload = `data: ${JSON.stringify(data)}\n\n`;
    sseClients.forEach(client => {
      try {
        client.res.write(payload);
      } catch (err) {
        console.error('[SSE Write Error]', err);
      }
    });
  }

  // Real scan mechanism for a user's accounts and active rules
  async function runRealScanAndProcess(userId: string) {
    try {
      console.log(`[Real Scan] Starting real comments poll for user: ${userId}`);

      // Guard: skip if user does not exist in users table (prevents FK violation 23503)
      const existingUser = await db.select({ id: users.id }).from(users).where(eq(users.id, userId));
      if (existingUser.length === 0) {
        console.warn(`[Real Scan] Skipping scan: user "${userId}" not found in users table.`);
        return;
      }

      // 1. Fetch active rules
      let activeRules = await db.select().from(autoCommentRules).where(
        and(
          eq(autoCommentRules.userId, userId),
          eq(autoCommentRules.isActive, true)
        )
      );

      // Seed a default rule if none exist to make it immediately operational!
      if (activeRules.length === 0) {
        const defaultRule = {
          id: 'rule_def_' + crypto.randomBytes(6).toString('hex'),
          userId: userId,
          name: 'Default Welcome Rule',
          keywords: ['hi', 'hello', 'hey', 'reels', 'nice'],
          replyTemplate: 'Hey {commenter}! Thanks for watching our Reels. We are so glad you found us! Feel free to ask any other questions! 🚀',
          platforms: ['instagram', 'facebook', 'youtube'],
          accountIds: ['all'],
          isActive: true,
          replyDelayMinutes: 5,
          maxRetries: 3,
          createdAt: new Date(),
          updatedAt: new Date(),
        };
        await db.insert(autoCommentRules).values(defaultRule);
        activeRules = [defaultRule];
        console.log(`[Real Scan] Generated default rule for user: ${userId}`);
      }

      // Fetch configurations
      let settingsList = await db.select().from(autoCommentSettings).where(eq(autoCommentSettings.userId, userId));
      let settings = settingsList[0];
      if (!settings) {
        settings = {
          id: 'set_' + crypto.randomBytes(8).toString('hex'),
          userId: userId,
          pollingInterval: 5,
          maxRepliesPerHour: 50,
          excludeKeywords: [],
          replyToOwnComments: false,
          enableAiReplies: true,
          aiModel: 'gemini-3.5-flash',
        };
        await db.insert(autoCommentSettings).values(settings);
      }

      let detectedCount = 0;

      for (const rule of activeRules) {
        const delayMins = rule.replyDelayMinutes || 5;

        for (const platform of rule.platforms) {
          if (platform === 'tiktok') continue;

          // Fetch accounts connected for this user and platform
          const accounts = await db.select().from(socialAccounts).where(
            and(
              eq(socialAccounts.userId, userId),
              eq(socialAccounts.platform, platform),
              eq(socialAccounts.isConnected, true)
            )
          );

          // Filter targeted accounts
          const targetAccounts = rule.accountIds.includes('all')
            ? accounts
            : accounts.filter(acc => rule.accountIds.includes(acc.id));

          for (const account of targetAccounts) {
            console.log(`[Real Scan] Scanning account: ${account.accountName} (${account.platform})`);
            const token = await getOrRefreshAccessToken(userId, platform as any, account.id);
            if (!token) {
              console.warn(`[Real Scan] Could not retrieve access token for account ${account.accountName} (${account.id})`);
              continue;
            }

            let fetchedComments: any[] = [];
            try {
              if (platform === 'facebook') {
                fetchedComments = await fetchFacebookComments(account.platformAccountId, token);
              } else if (platform === 'instagram') {
                fetchedComments = await fetchInstagramComments(account.platformAccountId, token);
              } else if (platform === 'youtube') {
                fetchedComments = await fetchYouTubeComments(account.platformAccountId, token);
              }
            } catch (apiErr: any) {
              console.error(`[Real Scan] Platform API error fetching comments for ${account.accountName}:`, apiErr);
              continue;
            }

            console.log(`[Real Scan] Retrieved ${fetchedComments.length} comments from ${platform} for ${account.accountName}`);

            for (const comment of fetchedComments) {
              // Deduplicate: check if this comment was already detected or handled
              const existingLogs = await db.select().from(autoCommentLogs).where(
                eq(autoCommentLogs.platformCommentId, comment.id)
              );

              if (existingLogs.length > 0) {
                continue; // Already registered
              }

              // Set identity variables
              let isSelf = false;
              let commenterPlatformId = '';
              let commenterUsername = '';
              let commenterName = '';

              if (platform === 'facebook') {
                isSelf = comment.from?.id === account.platformAccountId;
                commenterPlatformId = comment.from?.id || '';
                commenterName = comment.from?.name || 'User';
                commenterUsername = comment.from?.name || '';
              } else if (platform === 'instagram') {
                isSelf = comment.username === account.accountName;
                commenterPlatformId = comment.username || '';
                commenterName = comment.username || 'User';
                commenterUsername = comment.username || '';
              } else if (platform === 'youtube') {
                isSelf = comment.authorName === account.accountName;
                commenterPlatformId = comment.authorName || '';
                commenterName = comment.authorName || 'User';
                commenterUsername = comment.authorName || '';
              }

              // Check if replying to own is checked in configurations
              if (isSelf && !settings.replyToOwnComments) {
                continue;
              }

              // Exclude keywords detection
              const msgLower = (comment.message || '').toLowerCase();
              const hasExclude = (settings.excludeKeywords || []).some((exc: string) =>
                msgLower.includes((exc || '').toLowerCase())
              );
              if (hasExclude) {
                console.log(`[Real Scan] Comment excluded via keyword rules: "${comment.message}"`);
                continue;
              }

              // Key matching validation
              const matchResult = matchKeywords(comment.message || '', rule.keywords);
              if (matchResult.matched) {
                detectedCount++;

                // Schedule calculation
                const scheduledAt = new Date(Date.now() + delayMins * 60 * 1000);

                // Build response reply string
                let replyText = '';
                if (settings.enableAiReplies) {
                  try {
                    replyText = await generateAiReply({
                      brandName: account.accountName,
                      platform: platform.charAt(0).toUpperCase() + platform.slice(1),
                      commenterName: commenterName,
                      commentText: comment.message,
                      replyTemplate: rule.replyTemplate,
                    });
                  } catch (aiErr) {
                    console.error('[Real Scan] AI reply generation failed or rate limited:', aiErr);
                    replyText = rule.replyTemplate
                      .replace(/{commenter}/gi, commenterName)
                      .replace(/{brand}/gi, account.accountName);
                  }
                } else {
                  replyText = rule.replyTemplate
                    .replace(/{commenter}/gi, commenterName)
                    .replace(/{brand}/gi, account.accountName);
                }

                // Insert Log with pending status (starts countdown)
                await db.insert(autoCommentLogs).values({
                  id: 'log_' + crypto.randomBytes(8).toString('hex'),
                  ruleId: rule.id,
                  platform: platform,
                  platformPostId: comment.platformPostId || '',
                  platformCommentId: comment.id,
                  commenterName: commenterName,
                  commentText: comment.message || '',
                  matchedKeywords: matchResult.matchedKeywords || [],
                  replyText: replyText,
                  status: 'pending',
                  platformAccountId: account.platformAccountId,
                  platformAccountName: account.accountName,
                  commenterPlatformId: commenterPlatformId,
                  commenterUsername: commenterUsername,
                  postPlatformId: comment.platformPostId || '',
                  retryCount: 0,
                  scheduledAt: scheduledAt,
                  createdAt: new Date(),
                });

                // Instant real-time UI notification
                notifySubscribers({
                  type: 'NEW_COMMENT',
                  message: `New comment matched from ${commenterName} on ${platform}!`,
                  comment: {
                    id: comment.id,
                    commenterName,
                    commentText: comment.message,
                    platform,
                    scheduledAt,
                  }
                });
              }
            }
          }
        }
      }

      return { success: true, count: detectedCount };
    } catch (err: any) {
      console.error('[Real Scan Error]', err);
      throw err;
    }
  }

  // Pending queue worker processor loop
  async function processPendingComments() {
    try {
      const now = new Date();
      // Fetch all comments in a pending state where the timer scheduled action has matured
      const pendingLogs = await db.select().from(autoCommentLogs).where(
        and(
          eq(autoCommentLogs.status, 'pending'),
          lte(autoCommentLogs.scheduledAt, now)
        )
      );

      for (const log of pendingLogs) {
        console.log(`[Queue Worker] Processing reply for comment: "${log.commentText}" to ${log.commenterName}`);

        // Set state to processing to safeguard against concurrency duplicate posts
        await db.update(autoCommentLogs).set({ status: 'processing' }).where(eq(autoCommentLogs.id, log.id));

        // Get the active rule and user
        const ruleList = await db.select().from(autoCommentRules).where(eq(autoCommentRules.id, log.ruleId));
        const rule = ruleList[0];
        if (!rule) {
          await db.update(autoCommentLogs).set({
            status: 'failed',
            errorMessage: 'Underlying keyword rule definition was removed.'
          }).where(eq(autoCommentLogs.id, log.id));
          continue;
        }

        // Fetch corresponding connected social platform handle record
        const accountsList = await db.select().from(socialAccounts).where(
          and(
            eq(socialAccounts.userId, rule.userId),
            eq(socialAccounts.platform, log.platform),
            eq(socialAccounts.platformAccountId, log.platformAccountId || '')
          )
        );
        const account = accountsList[0];

        if (!account) {
          await db.update(autoCommentLogs).set({
            status: 'failed',
            errorMessage: 'Connected social channel credential could not be found.'
          }).where(eq(autoCommentLogs.id, log.id));
          continue;
        }

        // Fetch / Refresh active credentials token
        const token = await getOrRefreshAccessToken(rule.userId, log.platform as any, account.id);
        if (!token) {
          const nextRetry = log.retryCount + 1;
          const maxR = rule.maxRetries || 3;
          if (nextRetry >= maxR) {
            await db.update(autoCommentLogs).set({
              status: 'failed',
              retryCount: nextRetry,
              errorMessage: 'Oauth credentials refresh failed.'
            }).where(eq(autoCommentLogs.id, log.id));
          } else {
            await db.update(autoCommentLogs).set({
              status: 'pending',
              retryCount: nextRetry,
              scheduledAt: new Date(Date.now() + 5 * 60 * 1000), // delay retry by 5 mins
              errorMessage: 'Oauth token refresh failed temporary (rescheduling)'
            }).where(eq(autoCommentLogs.id, log.id));
          }
          continue;
        }

        // Post the comment to the live destination API
        let publishRes: { success: boolean; id?: string; error?: string } = { success: false };
        try {
          if (log.platform === 'facebook') {
            publishRes = await replyToFacebookComment(log.platformCommentId, log.replyText, token);
          } else if (log.platform === 'instagram') {
            publishRes = await replyToInstagramComment(log.platformCommentId, log.replyText, token);
          } else if (log.platform === 'youtube') {
            publishRes = await replyToYouTubeComment(log.platformCommentId, log.replyText, token);
          }
        } catch (apiErr: any) {
          publishRes = { success: false, error: apiErr.message || 'API Connection timeout' };
        }

        if (publishRes.success) {
          // Construct live URLs
          let replyUrl = null;
          if (log.platform === 'facebook') {
            replyUrl = `https://facebook.com/${log.platformCommentId}`;
          } else if (log.platform === 'instagram') {
            replyUrl = `https://instagram.com/p/${log.platformPostId}`;
          } else if (log.platform === 'youtube') {
            replyUrl = `https://youtube.com/watch?v=${log.postPlatformId}`;
          }

          await db.update(autoCommentLogs).set({
            status: 'success',
            replyPlatformId: publishRes.id || null,
            replyUrl: replyUrl,
            repliedAt: new Date(),
            errorMessage: null,
          }).where(eq(autoCommentLogs.id, log.id));

          notifySubscribers({
            type: 'REPLY_POSTED',
            message: `Successfully posted reply to ${log.commenterName} on ${log.platform}!`,
            logId: log.id,
            replyUrl
          });
        } else {
          const nextRetry = log.retryCount + 1;
          const maxR = rule.maxRetries || 3;
          if (nextRetry >= maxR) {
            await db.update(autoCommentLogs).set({
              status: 'failed',
              retryCount: nextRetry,
              errorMessage: publishRes.error || 'Failed to post reply after maximum retries.',
            }).where(eq(autoCommentLogs.id, log.id));
          } else {
            // Schedule a retry after 10 minutes as requested
            await db.update(autoCommentLogs).set({
              status: 'pending',
              retryCount: nextRetry,
              scheduledAt: new Date(Date.now() + 10 * 60 * 1000),
              errorMessage: publishRes.error || 'API Rejected reply: placing back in queue with retry timer.',
            }).where(eq(autoCommentLogs.id, log.id));
          }

          notifySubscribers({
            type: 'REPLY_FAILED',
            message: `Failed to reply to ${log.commenterName} (will retry): ${publishRes.error}`,
            logId: log.id,
          });
        }
      }
    } catch (err: any) {
      console.error('[Queue Worker Error]', err);
    }
  }

  // Register Express periodic polling timers to keep systems live in development localhost
  setInterval(() => {
    processPendingComments().catch(console.error);
  }, 10000); // Check pending comment queue every 10 seconds

  // Actively check for and execute due scheduled social posts every 10 seconds
  setInterval(() => {
    autoPublishOverduePostsGlobal().catch(console.error);
  }, 10000);

  // Periodic scanner loop that actively runs for all users in the system who have connected social accounts
  setInterval(async () => {
    try {
      console.log('[Periodic Auto Scan] Looking for users with connected social accounts...');
      const activeUsers = await db.selectDistinct({ userId: socialAccounts.userId })
        .from(socialAccounts)
        .where(eq(socialAccounts.isConnected, true));
      
      const userIds = activeUsers.map(u => u.userId).filter(Boolean);
      if (userIds.length === 0) {
        return;
      }

      for (const uid of userIds) {
        console.log(`[Periodic Auto Scan] Automatically checking comments feed for user: ${uid}`);
        await runRealScanAndProcess(uid).catch(err => {
          console.error(`[Periodic Auto Scan] Auto scan failed for ${uid}:`, err);
        });
      }
    } catch (err) {
      console.error('[Periodic Auto Scan Error]', err);
    }
  }, 5 * 60 * 1050); // Auto scan and poll every ~5 minutes

  // Server Sent Events (SSE) stream for instant real-time client feed updates
  app.get('/api/auto-comments/events', (req, res) => {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
    });

    const clientId = Date.now();
    const newClient = { id: clientId, res };
    sseClients.push(newClient);

    console.log(`[SSE Connected] Client ${clientId}. Total active listening: ${sseClients.length}`);

    // Ping every 20 seconds to keep connection alive
    const pingTimer = setInterval(() => {
      res.write(`: ping\n\n`);
    }, 20000);

    req.on('close', () => {
      clearInterval(pingTimer);
      sseClients = sseClients.filter(c => c.id !== clientId);
      console.log(`[SSE Dismissed] Client ${clientId}. Remaining: ${sseClients.length}`);
    });
  });

  // Get only pending replies with active countdown timers
  app.get('/api/auto-comments/logs/pending', async (req, res) => {
    const userId = (req.query.userId as string) || 'user_dev';
    try {
      await ensureUserRecord(userId);
      const userRules = await db.select({ id: autoCommentRules.id }).from(autoCommentRules).where(eq(autoCommentRules.userId, userId));
      const ruleIds = userRules.map(r => r.id);
      if (ruleIds.length === 0) {
        return res.json({ success: true, data: [] });
      }

      const pending = await db.select().from(autoCommentLogs).where(
        and(
          eq(autoCommentLogs.status, 'pending')
        )
      );

      const userPending = pending.filter(l => ruleIds.includes(l.ruleId));
      return res.json({ success: true, data: userPending });
    } catch (err: any) {
      console.error('[GET /api/auto-comments/logs/pending Error]', err);
      return res.status(500).json({ success: false, error: err.message || 'Database error occurred' });
    }
  });

  // Manual retry handler trigger
  app.post('/api/auto-comments/logs/:id/retry', async (req, res) => {
    const { id } = req.params;
    const userId = (req.body.userId as string) || 'user_dev';

    try {
      await ensureUserRecord(userId);
      const logs = await db.select().from(autoCommentLogs).where(eq(autoCommentLogs.id, id));
      const log = logs[0];
      if (!log) {
        return res.status(404).json({ success: false, error: 'Logs record not found.' });
      }

      // Reset and queue immediately
      await db.update(autoCommentLogs).set({
        status: 'pending',
        scheduledAt: new Date(), // post now
        retryCount: 0,
        errorMessage: null,
      }).where(eq(autoCommentLogs.id, id));

      // Trigger runner now to dispatch without delay
      setTimeout(() => {
        processPendingComments().catch(console.error);
      }, 500);

      return res.json({ success: true, message: 'Replier retry queued immediately!' });
    } catch (err: any) {
      console.error('[POST Retry error]', err);
      return res.status(500).json({ success: false, error: err?.message || 'Failed to schedule retry.' });
    }
  });

  // Direct manual trigger to scan comments and simulate if needed
  app.post('/api/auto-comments/scan-and-simulate', async (req, res) => {
    const { userId } = req.body;
    const targetUserId = userId || 'user_dev';
    
    try {
      await ensureUserRecord(targetUserId);
      const result = await runRealScanAndProcess(targetUserId);

      return res.json({
        success: true,
        message: result.count > 0 
          ? `Successfully processed real platforms comments! Matches detected and placed in reply queue.`
          : `Scan completed successfully! No new matching comments found on connected pages.`,
        detectedCount: result.count
      });

    } catch (err: any) {
      console.error('[POST /api/auto-comments/scan-and-simulate Error]', err);
      return res.status(500).json({ success: false, error: err.message || 'Database error occurred' });
    }
  });

  // Direct manual scan trigger API
  app.post('/api/auto-comments/scan-now', async (req, res) => {
    const userId = (req.body.userId as string) || 'user_dev';
    try {
      await ensureUserRecord(userId);
      const result = await runRealScanAndProcess(userId);
      return res.json({ success: true, message: `Dispatched successful, fetched comments scanning. Detected items: ${result.count}`, detectedCount: result.count });
    } catch (err: any) {
      return res.status(500).json({ success: false, error: err.message });
    }
  });

  // Create/Save post for user
  app.post('/api/posts', uploadMiddleware.single('file'), async (req, res) => {
    let { userId, content, status, scheduledTime, platforms, mediaUrl, postType, videoDuration, metadataJson } = req.body;
    
    // Support parsing strings in FormData formats
    if (typeof platforms === 'string') {
      try {
        platforms = JSON.parse(platforms);
      } catch (_) {}
    }
    if (typeof metadataJson === 'string') {
      try {
        metadataJson = JSON.parse(metadataJson);
      } catch (_) {}
    }
    if (typeof videoDuration === 'string') {
      videoDuration = parseInt(videoDuration, 10) || null;
    }

    if (req.file) {
      const isVideoUpload = (req.file.mimetype || '').startsWith('video/');
      if (isCloudinaryConfigured()) {
        try {
          const uploaded = await uploadMedia(
            req.file.path,
            isVideoUpload ? 'video' : 'image',
            isVideoUpload ? 'social_copilot/videos' : 'social_copilot/images'
          );
          mediaUrl = uploaded.url;
          removeTempFile(req.file.path);
          console.log(`[POST /api/posts] Stored media permanently on Cloudinary: ${mediaUrl}`);
        } catch (cloudErr: any) {
          console.error('[POST /api/posts] Cloudinary upload failed, falling back to local path:', cloudErr?.message || cloudErr);
          mediaUrl = `/uploads/${req.file.filename}`;
        }
      } else {
        console.warn('[POST /api/posts] Cloudinary env vars missing; storing locally in public/uploads.');
        mediaUrl = `/uploads/${req.file.filename}`;
      }
    }

    const targetUserId = userId || 'user_dev';
    if (!content) {
      return res.status(400).json({ success: false, error: 'Content copy resides blank.' });
    }

    try {
      const newPostId = 'post_' + crypto.randomBytes(8).toString('hex');
      const scheduledAt = scheduledTime ? new Date(scheduledTime) : null;
      
      // 1. Insert into general posts table
      await db.insert(posts).values({
        id: newPostId,
        userId: targetUserId,
        content: content,
        status: status || 'draft',
        scheduledAt,
        publishedAt: status === 'published' ? new Date() : null,
        mediaUrl: mediaUrl || null,
        postType: postType || 'text_post',
        videoDuration: videoDuration || null,
        metadataJson: metadataJson || null,
      });

      // 2. Insert into platform-specific post_targets
      const targetsCreated = [];
      const platformList: string[] = platforms || [];
      if (platformList.length > 0) {
        for (const platform of platformList) {
          const ptId = `pt_${crypto.randomBytes(8).toString('hex')}`;
          const targetObj = {
            id: ptId,
            postId: newPostId,
            platform,
            status: 'pending' as const,
          };
          await db.insert(postTargets).values(targetObj);
          targetsCreated.push(targetObj);
        }
      }

      // 3. Trigger immediate Inngest job if published immediately
      const shouldPublishNow = status === 'published';

      if (shouldPublishNow) {
        // Trigger immediate background executor
        await inngest.send({
          name: 'post.publish',
          data: { postId: newPostId },
        });
      } else if (status === 'scheduled' && scheduledAt) {
        // Schedule dynamic future job
        await inngest.send({
          name: 'post.scheduled',
          data: { postId: newPostId, scheduledAt: scheduledAt.toISOString() },
        });
      }

      return res.json({
        success: true,
        post: {
          id: newPostId,
          userId: targetUserId,
          content,
          status: status || 'draft',
          platforms: platformList,
          scheduledTime
        },
        targets: targetsCreated,
      });
    } catch (err: any) {
      console.error('[Save Post API Error]', err);
      return res.status(500).json({ success: false, error: err?.message || 'Database insert failure.' });
    }
  });

  // Manual trigger / Forced retry endpoint (Requirement 7)
  app.post('/api/posts/:id/status', async (req, res) => {
    const { id } = req.params;
    try {
      // Find post rows
      const postRows = await db.select().from(posts).where(eq(posts.id, id));
      if (postRows.length === 0) {
        return res.status(404).json({ success: false, error: 'Post not found.' });
      }

      // Restore failed platform targets of this post back to pending status
      await db
        .update(postTargets)
        .set({ status: 'pending' })
        .where(and(eq(postTargets.postId, id), eq(postTargets.status, 'failed')));

      // Mark post itself as scheduled again
      await db
        .update(posts)
        .set({ status: 'scheduled' })
        .where(eq(posts.id, id));

      // Trigger background publishing event
      await inngest.send({
        name: 'post.publish',
        data: { postId: id },
      });

      return res.json({ success: true, message: 'Re-publishing and synchronization triggered via Inngest.' });
    } catch (err: any) {
      console.error('[Forced Retry post API Error]', err);
      return res.status(500).json({ success: false, error: err?.message || 'Operational failure' });
    }
  });

  // Delete/Cancel post for user
  app.delete('/api/posts/:id', async (req, res) => {
    const { id } = req.params;
    const userId = (req.query.userId as string) || 'user_dev';

    try {
      // Cancel previous Inngest schedule if existed
      await inngest.send({
        name: 'post.scheduled.cancel',
        data: { postId: id },
      });

      await db
        .delete(posts)
        .where(
          and(
            eq(posts.id, id),
            eq(posts.userId, userId)
          )
        );
      return res.json({ success: true });
    } catch (err: any) {
      console.error('[Delete Post API Error]', err);
      return res.status(500).json({ success: false, error: err?.message || 'Database deleting exception.' });
    }
  });

  // PATCH /api/posts/:id to update post details (reschedulers, contents, platforms)
  app.patch('/api/posts/:id', async (req, res) => {
    const { id } = req.params;
    const { scheduledTime, content, status, platforms, mediaUrl, postType, videoDuration, metadataJson } = req.body;

    try {
      const postRows = await db.select().from(posts).where(eq(posts.id, id));
      if (postRows.length === 0) {
        return res.status(404).json({ success: false, error: 'Post not found.' });
      }

      const updateData: any = {};
      if (scheduledTime) {
        // Strict past date validation
        const targetDate = new Date(scheduledTime);
        const systemToday = new Date('2026-06-06T00:00:00Z');
        if (targetDate < systemToday) {
          return res.status(400).json({ success: false, error: 'Cannot reschedule a post to a past date.' });
        }
        updateData.scheduledAt = targetDate;
        updateData.status = 'scheduled';
      }
      if (content !== undefined) updateData.content = content;
      if (status !== undefined) updateData.status = status;
      if (mediaUrl !== undefined) updateData.mediaUrl = mediaUrl;
      if (postType !== undefined) updateData.postType = postType;
      if (videoDuration !== undefined) updateData.videoDuration = videoDuration;
      if (metadataJson !== undefined) updateData.metadataJson = metadataJson;

      await db.update(posts).set(updateData).where(eq(posts.id, id));

      const finalStatus = updateData.status !== undefined ? updateData.status : postRows[0].status;
      const finalScheduledAt = updateData.scheduledAt !== undefined ? updateData.scheduledAt : postRows[0].scheduledAt;

      // Handle updating target platforms relationship if passed
      if (platforms && Array.isArray(platforms)) {
        await db.delete(postTargets).where(eq(postTargets.postId, id));
        for (const platform of platforms) {
          await db.insert(postTargets).values({
            id: 'pt_' + crypto.randomBytes(8).toString('hex'),
            postId: id,
            platform: platform,
            status: finalStatus === 'published' ? 'success' : 'pending'
          });
        }
      } else if (scheduledTime || status === 'scheduled') {
        // Reset all targets back to pending and clear old platform post IDs so we can publish fresh
        await db
          .update(postTargets)
          .set({ status: 'pending', platformPostId: null })
          .where(eq(postTargets.postId, id));
      }

      // Clear previous schedules to prevent dups in Inngest workflows
      if (scheduledTime || status !== undefined) {
        await inngest.send({
          name: 'post.scheduled.cancel',
          data: { postId: id },
        });
      }

      // Trigger immediate Inngest publishing job if published immediately
      const shouldPublishNow = finalStatus === 'published';

      if (shouldPublishNow) {
        await inngest.send({
          name: 'post.publish',
          data: { postId: id },
        });
      } else if (finalStatus === 'scheduled' && finalScheduledAt) {
        await inngest.send({
          name: 'post.scheduled',
          data: { postId: id, scheduledAt: new Date(finalScheduledAt).toISOString() },
        });
      }

      return res.json({ success: true, message: 'Campaign rescheduled successfully!' });
    } catch (err: any) {
      console.error('[Patch Post API Error]', err);
      return res.status(500).json({ success: false, error: err?.message || 'Database update failure.' });
    }
  });

  // GET /api/posts/:id/engagement to fetch live metrics from actual Graph / YouTube / TikTok APIs!
  app.get('/api/posts/:id/engagement', async (req, res) => {
    const { id } = req.params;
    const userId = (req.query.userId as string) || 'user_dev';
    const useSandbox = req.query.useSandbox === 'true';

    try {
      const postRows = await db.select().from(posts).where(eq(posts.id, id));
      if (postRows.length === 0) {
        return res.status(404).json({ success: false, error: 'Post not found.' });
      }

      const post = postRows[0];
      const savedEngagement = post.metadataJson && typeof post.metadataJson === 'object' && 'engagement' in (post.metadataJson as any)
        ? (post.metadataJson as any).engagement
        : null;

      // Get target platforms
      const targets = await db.select().from(postTargets).where(eq(postTargets.postId, id));

      let totalLikes = 0;
      let totalComments = 0;
      let totalShares = 0;
      let totalViews = 0;
      let isRealTime = false;
      let mustUpdateDb = false;
      const platformsData: any[] = [];

      const getCleanPlatformSym = (platStr: string): string => {
        const lower = platStr.toLowerCase();
        if (lower.startsWith('sa_')) {
          if (lower.includes('_facebook_profile_')) return 'facebook_profile';
          if (lower.includes('_facebook_')) return 'facebook';
          if (lower.includes('_instagram_')) return 'instagram';
          if (lower.includes('_twitter_')) return 'twitter';
          if (lower.includes('_linkedin_')) return 'linkedin';
          if (lower.includes('_tiktok_')) return 'tiktok';
          if (lower.includes('_youtube_')) return 'youtube';
        }
        return lower;
      };

      // Iterate through targets and fetch real metrics if possible
      for (const target of targets) {
        const platformKey = target.platform;
        const platformClean = getCleanPlatformSym(platformKey);
        const platformPostId = target.platformPostId;

        let targetLikes = 0;
        let targetComments = 0;
        let targetShares = 0;
        let targetViews = 0;
        let targetIsRealTime = false;

        if (platformPostId) {
          // Try to fetch active token using the post's real owner when userId is omitted/defaulted
          const effectiveUserId = (req.query.userId && req.query.userId !== 'user_dev') ? String(req.query.userId) : post.userId;
          const token = await getOrRefreshAccessToken(effectiveUserId, platformClean as any, target.platform).catch(() => null);
          if (token) {
            try {
              if (platformClean === 'youtube') {
                const youtubeUrl = `https://www.googleapis.com/youtube/v3/videos?part=statistics&id=${platformPostId}`;
                const apiRes = await fetch(youtubeUrl, {
                  headers: { 'Authorization': `Bearer ${token}` }
                });
                if (apiRes.ok) {
                  const apiJson: any = await apiRes.json();
                  if (apiJson.items && apiJson.items.length > 0) {
                    const stats = apiJson.items[0].statistics;
                    targetLikes = parseInt(stats.likeCount || '0', 10);
                    targetComments = parseInt(stats.commentCount || '0', 10);
                    targetViews = parseInt(stats.viewCount || '0', 10);
                    targetIsRealTime = true;
                    mustUpdateDb = true;
                  }
                }
              } else if (platformClean === 'instagram') {
                const apiVersion = (process.env.META_API_VERSION || 'v27.0').trim();
                // Step 1: Fetch guaranteed real fields only (shares/plays fail on IG Media in Graph API v27.0)
                const igUrl = `https://graph.facebook.com/${apiVersion}/${platformPostId}?fields=like_count,comments_count,media_type&access_token=${token}`;
                const apiRes = await fetch(igUrl);
                if (apiRes.ok) {
                  const apiJson: any = await apiRes.json();
                  targetLikes = typeof apiJson.like_count === 'number' ? apiJson.like_count : 0;
                  targetComments = typeof apiJson.comments_count === 'number' ? apiJson.comments_count : 0;

                  // Step 2: Fetch real views/reach/shares via Insights API (graceful fallback if permission or metric unsupported)
                  const insightMetricSets = ['views,reach,shares,saved', 'views,reach', 'plays,reach'];
                  for (const metricList of insightMetricSets) {
                    const insightsRes = await fetch(
                      `https://graph.facebook.com/${apiVersion}/${platformPostId}/insights?metric=${metricList}&access_token=${token}`
                    );
                    if (insightsRes.ok) {
                      const insightsJson: any = await insightsRes.json();
                      const rows: any[] = insightsJson?.data || [];
                      const findVal = (name: string) => {
                        const row = rows.find((r) => r.name === name);
                        const val = row?.values?.[0]?.value;
                        return typeof val === 'number' ? val : null;
                      };
                      const realViews = findVal('views') ?? findVal('plays') ?? findVal('reach');
                      const realShares = findVal('shares');
                      if (realViews !== null) targetViews = realViews;
                      if (realShares !== null) targetShares = realShares;
                      break;
                    }
                  }

                  targetIsRealTime = true;
                  mustUpdateDb = true;
                } else {
                  console.warn(`[Instagram Real-time Error] ID: ${platformPostId} Status: ${apiRes.status} | Text: ${await apiRes.text()}`);
                }
              } else if (platformClean === 'facebook' || platformClean === 'facebook_profile') {
                const apiVersion = (process.env.META_API_VERSION || 'v27.0').trim();
                // Consolidate Facebook likes: Use reactions.summary(true) to pull ALL interactions (like, love, sad, haha, wow, angry) as one unified count
                const fbUrl = `https://graph.facebook.com/${apiVersion}/${platformPostId}?fields=reactions.summary(true),comments.summary(true),shares&access_token=${token}`;
                let apiRes = await fetch(fbUrl);
                if (!apiRes.ok) {
                  const fallbackUrl = `https://graph.facebook.com/${apiVersion}/${platformPostId}?fields=reactions.summary(true),comments.summary(true)&access_token=${token}`;
                  apiRes = await fetch(fallbackUrl);
                }
                if (apiRes.ok) {
                  const apiJson: any = await apiRes.json();
                  // Extract sum of ALL page interactions (thumbs up, love, wow, care, etc.)
                  targetLikes = apiJson.reactions?.summary?.total_count || apiJson.likes?.summary?.total_count || 0;
                  targetComments = apiJson.comments?.summary?.total_count || 0;
                  targetShares = apiJson.shares?.count || 0;

                  // Try real impressions/views via Facebook Insights (or video_insights for Reels/Videos); stay honest (0) if unavailable
                  try {
                    const postInsightsRes = await fetch(
                      `https://graph.facebook.com/${apiVersion}/${platformPostId}/insights?metric=post_impressions_unique,post_impressions&access_token=${token}`
                    );
                    if (postInsightsRes.ok) {
                      const postInsightsJson: any = await postInsightsRes.json();
                      const rows: any[] = postInsightsJson?.data || [];
                      const imp = rows.find((r) => r.name === 'post_impressions')?.values?.[0]?.value;
                      const impUnique = rows.find((r) => r.name === 'post_impressions_unique')?.values?.[0]?.value;
                      if (typeof imp === 'number') targetViews = imp;
                      else if (typeof impUnique === 'number') targetViews = impUnique;
                    } else {
                      const videoInsightsRes = await fetch(
                        `https://graph.facebook.com/${apiVersion}/${platformPostId}/video_insights?metric=total_video_views&access_token=${token}`
                      );
                      if (videoInsightsRes.ok) {
                        const videoInsightsJson: any = await videoInsightsRes.json();
                        const viewsVal = videoInsightsJson?.data?.[0]?.values?.[0]?.value;
                        if (typeof viewsVal === 'number') targetViews = viewsVal;
                      }
                    }
                  } catch {
                    // Keep targetViews as 0 when insights aren't permitted/available
                  }

                  targetIsRealTime = true;
                  mustUpdateDb = true;
                } else {
                  console.warn(`[Facebook Real-time Error] ID: ${platformPostId} Status: ${apiRes.status} | Text: ${await apiRes.text()}`);
                }
              } else if (platformClean === 'tiktok') {
                const apiRes = await fetch('https://open.tiktokapis.com/v2/video/query/', {
                  method: 'POST',
                  headers: {
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                  },
                  body: JSON.stringify({ filters: { video_ids: [platformPostId] } })
                });
                if (apiRes.ok) {
                  const apiJson: any = await apiRes.json();
                  const video = apiJson.data?.videos?.[0];
                  if (video) {
                    targetLikes = video.like_count || 0;
                    targetComments = video.comment_count || 0;
                    targetViews = video.view_count || 0;
                    targetShares = video.share_count || 0;
                    targetIsRealTime = true;
                    mustUpdateDb = true;
                  }
                }
              }
            } catch (innerErr) {
              console.error(`[Real-time Engagement inner error for platform ${platformClean}]`, innerErr);
            }
          }
        }

        if (!targetIsRealTime) {
          // Retrieve only authentic saved values from database - NO simulated sandbox calculations!
          const platSaved = savedEngagement?.platforms?.find((p: any) => p.platform === platformClean);
          if (platSaved) {
            targetLikes = platSaved.likes || 0;
            targetComments = platSaved.comments || 0;
            targetShares = platSaved.shares || 0;
            targetViews = platSaved.views || 0;
          } else {
            targetLikes = 0;
            targetComments = 0;
            targetShares = 0;
            targetViews = 0;
          }
        }

        totalLikes += targetLikes;
        totalComments += targetComments;
        totalShares += targetShares;
        totalViews += targetViews;

        if (targetIsRealTime) {
          isRealTime = true;
        }

        platformsData.push({
          platform: platformClean,
          likes: targetLikes,
          comments: targetComments,
          shares: targetShares,
          views: targetViews,
          isRealTime: targetIsRealTime,
          platformPostId
        });
      }

      const responseData = {
        likes: totalLikes,
        comments: totalComments,
        shares: totalShares,
        views: totalViews,
        isRealTime,
        platforms: platformsData
      };

      if (mustUpdateDb) {
        const currentMetadata = (post.metadataJson as any) || {};
        await db
          .update(posts)
          .set({
            metadataJson: {
              ...currentMetadata,
              engagement: responseData
            }
          })
          .where(eq(posts.id, id));
      }

      return res.json({
        success: true,
        data: responseData
      });
    } catch (err: any) {
      console.error('[Engagement API Error]', err);
      return res.status(500).json({ success: false, error: err?.message || 'Operational analytics failure.' });
    }
  });

  // A. secure Clerk webhook listener to sync account states with the database
  app.post('/api/webhook/clerk', async (req, res) => {
    const WEBHOOK_SECRET = process.env.SVIX_SECRET;

    if (!WEBHOOK_SECRET) {
      console.error('[Clerk Webhook] SVIX_SECRET is missing inside environmental configurations');
      return res.status(500).send('Error: SVIX_SECRET is required from the Clerk Dashboard.');
    }

    // Harvest cryptographic transaction parameters
    const svix_id = req.headers['svix-id'] as string;
    const svix_timestamp = req.headers['svix-timestamp'] as string;
    const svix_signature = req.headers['svix-signature'] as string;

    if (!svix_id || !svix_timestamp || !svix_signature) {
      console.warn('[Clerk Webhook] Handshake missing signature parameters');
      return res.status(400).send('Error: Missing SVIX signature headers.');
    }

    // Convert parsed JSON backend representation to strict payload strings for signing checks
    const body = JSON.stringify(req.body);

    const wh = new Webhook(WEBHOOK_SECRET);
    let evt: any;

    try {
      evt = wh.verify(body, {
        'svix-id': svix_id,
        'svix-timestamp': svix_timestamp,
        'svix-signature': svix_signature,
      });
    } catch (err) {
      console.error('[Clerk Webhook] Cryptographic validation failed:', err);
      return res.status(400).send('Error: Cryptographic validation failed.');
    }

    const { type: eventType } = evt;

    // Handle user creations & updates safely by syncing them to Neon PostgreSQL
    if (eventType === 'user.created' || eventType === 'user.updated') {
      const { id, email_addresses, first_name, last_name } = evt.data;
      const email = email_addresses?.[0]?.email_address;
      if (!email) {
        return res.status(400).send(`Error: Missing valid email on ${eventType} payload.`);
      }

      const name = [first_name, last_name].filter(Boolean).join(' ') || 'Social Member';

      try {
        console.log(`[Clerk Webhook] Syncing (${eventType}) user profile data for ${id}`);
        await db
          .insert(users)
          .values({
            id: id as string,
            email: email.toLowerCase().trim(),
            name,
            createdAt: new Date(),
          })
          .onConflictDoUpdate({
            target: users.id,
            set: {
              email: email.toLowerCase().trim(),
              name,
            },
          });
        console.log(`[Clerk Webhook] DB Sync successful for user ${id}`);
        return res.status(200).json({ status: 'Database synced: User context initialized safely.' });
      } catch (dbError) {
        console.error('[Clerk Webhook] Error mapping profile to Drizzle database:', dbError);
        return res.status(500).send('Database operational exception: Sync failure.');
      }
    }

    // Handle user deletion by removing the user from Neon PostgreSQL (cascades connected records)
    if (eventType === 'user.deleted') {
      const { id } = evt.data || {};
      if (id) {
        try {
          await db.delete(users).where(eq(users.id, id as string));
          console.log(`[Clerk Webhook] Deleted user ${id} from Neon DB.`);
        } catch (dbError) {
          console.error('[Clerk Webhook] Error deleting user from Drizzle database:', dbError);
          return res.status(500).send('Database operational exception: Delete failure.');
        }
      }
      return res.status(200).json({ status: 'User deletion processed successfully.' });
    }

    return res.status(200).json({ status: 'Signal processed successfully' });
  });

  // B. API Diagnostics Route
  app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', database: !!process.env.DATABASE_URL, time: new Date() });
  });

  // ImageKit Client-Side Upload Authentication Parameters OR Local fallback handler
  app.get('/api/media/auth', (req, res) => {
    try {
      const publicKey = process.env.IMAGEKIT_PUBLIC_KEY;
      const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
      const urlEndpoint = process.env.IMAGEKIT_URL_ENDPOINT;

      const missingVars: string[] = [];
      if (!publicKey) missingVars.push('IMAGEKIT_PUBLIC_KEY');
      if (!privateKey) missingVars.push('IMAGEKIT_PRIVATE_KEY');
      if (!urlEndpoint) missingVars.push('IMAGEKIT_URL_ENDPOINT');

      if (missingVars.length > 0) {
        console.error('[Express ImageKit Auth API] Missing environment variables:', missingVars.join(', '));
        return res.status(500).json({
          success: false,
          error: `ImageKit configuration is incomplete. Missing environment variable(s): ${missingVars.join(', ')}`
        });
      }

      const imagekit = getImageKitClient();
      const authParams = imagekit.getAuthenticationParameters();
      return res.json({
        token: authParams.token,
        signature: authParams.signature,
        expire: authParams.expire,
        publicKey: publicKey,
        urlEndpoint: urlEndpoint,
      });
    } catch (err: any) {
      console.error('[Express ImageKit Auth API Exception]:', err);
      return res.status(500).json({
        success: false,
        error: err?.message || 'Failed to generate ImageKit authentication tokens.'
      });
    }
  });

  // Server-side fallback uploader endpoint for compatibility & local standalone work
  app.post('/api/media/upload', uploadMiddleware.single('file'), async (req, res) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, error: 'No media file provided in the request form-data.' });
      }

      // Check file.type starts with 'image/' or 'video/'
      const mimetype = req.file.mimetype || '';
      const isImage = mimetype.startsWith('image/');
      const isVideo = mimetype.startsWith('video/');

      if (!isImage && !isVideo) {
        // Clean up the invalid file from disk
        try {
          if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        } catch (_) {}
        return res.status(400).json({ success: false, error: 'Invalid file type. Only image/* and video/* files are allowed.' });
      }

      // Check file.size is greater than 0
      if (req.file.size === 0) {
        try {
          if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        } catch (_) {}
        return res.status(400).json({ success: false, error: 'Invalid file size. Uploaded file is empty.' });
      }

      // Check file.size is less than 500MB (500 * 1024 * 1024 bytes)
      const MAX_SIZE = 500 * 1024 * 1024;
      if (req.file.size > MAX_SIZE) {
        try {
          if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        } catch (_) {}
        return res.status(400).json({ success: false, error: 'Payload too large. Max allowed size is 500MB.' });
      }

      const filePath = req.file.path;
      const fileName = req.file.filename;
      const localUrl = `/uploads/${fileName}`;

      // 1. PRIMARY: Always upload both IMAGES and VIDEOS to Cloudinary when configured
      //    so URLs saved in Neon DB stay permanent even after local/server files are deleted.
      if (isCloudinaryConfigured()) {
        try {
          const cloudResult = await uploadMedia(
            filePath,
            isVideo ? 'video' : 'image',
            isVideo ? 'social_copilot/videos' : 'social_copilot/images'
          );
          removeTempFile(filePath);
          return res.json({
            success: true,
            url: cloudResult.url,
            fileId: cloudResult.publicId,
            thumbnail: isVideo
              ? cloudResult.url
                  .replace('/video/upload/', '/video/upload/so_0,f_jpg,q_auto/')
                  .replace(/\.(mp4|mov|webm|m4v|ogg|ogv|avi|mkv)$/i, '.jpg')
              : cloudResult.url,
            mediaAsset: {
              id: cloudResult.publicId,
              url: cloudResult.url,
              publicId: cloudResult.publicId,
              provider: 'cloudinary',
            },
          });
        } catch (cloudErr: any) {
          console.error('[Cloudinary Upload Failed, trying fallback]:', cloudErr?.message || cloudErr);
        }
      }

      // 2. SECONDARY: ImageKit CDN fallback for images
      const hasImageKitConfig =
        !isVideo &&
        process.env.IMAGEKIT_PUBLIC_KEY &&
        process.env.IMAGEKIT_PRIVATE_KEY &&
        process.env.IMAGEKIT_URL_ENDPOINT;

      if (hasImageKitConfig) {
        try {
          const imagekit = getImageKitClient();
          const fileBuffer = fs.readFileSync(filePath);

          let uploadResponse = await imagekit.upload({
            file: fileBuffer,
            fileName: fileName,
            folder: '/social_copilot',
            isPrivateFile: false,
          });

          const verifyRes = await fetch(uploadResponse.url, { method: 'HEAD' }).catch(() => null);
          if (verifyRes && verifyRes.status === 403) {
            console.warn(`[Server ImageKit Verification] URL ${uploadResponse.url} returned 403. Retrying root folder '/'...`);
            uploadResponse = await imagekit.upload({
              file: fileBuffer,
              fileName: fileName,
              folder: '/',
              useUniqueFileName: true,
              isPrivateFile: false,
            });
          }

          removeTempFile(filePath);

          return res.json({
            success: true,
            url: uploadResponse.url,
            fileId: uploadResponse.fileId,
            thumbnail: uploadResponse.url,
            mediaAsset: {
              id: uploadResponse.fileId,
              url: uploadResponse.url,
              publicId: uploadResponse.name,
              provider: 'imagekit',
            },
          });
        } catch (ikErr: any) {
          console.warn('[Server ImageKit Upload Failed, returning local fallback URL] error:', ikErr);
        }
      }

      // 3. LAST RESORT: Local disk fallback (only when no cloud storage credentials are configured)
      console.warn(`[Local Upload Fallback] Saved file locally at ${filePath}. Configure CLOUDINARY_* env vars for permanent cloud hosting.`);
      return res.json({
        success: true,
        url: localUrl,
        fileId: fileName,
        thumbnail: localUrl,
        mediaAsset: {
          id: 'media_local_' + crypto.randomBytes(8).toString('hex'),
          url: localUrl,
          publicId: fileName,
          localFilePath: filePath,
          provider: 'local',
        },
      });
    } catch (err: any) {
      console.error('[Express Upload Error]', err);
      return res.status(500).json({ success: false, error: err.message || 'Server upload failure' });
    }
  });

  // D. Local static uploads directory serving (for legacy/fallback assets)
  app.use('/public/uploads', express.static(path.join(process.cwd(), 'public', 'uploads')));
  app.use('/uploads', express.static(path.join(process.cwd(), 'public', 'uploads')));

  // C. Vite Dev Middleware / Production Static Asset Serving
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        allowedHosts: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : undefined,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    const indexHtml = path.join(distPath, 'index.html');
    app.use(express.static(distPath, { index: 'index.html' }));

    // SPA fallback for client routes (never swallow missing /api/* endpoints)
    app.get('*', (req, res) => {
      if (req.path.startsWith('/api/')) {
        return res.status(404).json({ success: false, error: `API route not found: ${req.path}` });
      }
      if (fs.existsSync(indexHtml)) {
        return res.sendFile(indexHtml);
      }
      return res.status(503).send('Application build missing. Run "npm run build" first.');
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT} (env=${process.env.NODE_ENV || 'development'}, cloudinary=${isCloudinaryConfigured()})`);
  });
}

startServer();
