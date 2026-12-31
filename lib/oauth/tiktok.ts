import { getCallbackUrl } from './config';
import { encrypt, decrypt } from './crypto';
import { db } from '../db';
import { socialAccounts } from '../db/schema';
import { eq } from 'drizzle-orm';
import crypto from 'crypto';

interface PKCEPair {
  codeVerifier: string;
  codeChallenge: string;
}

function generatePKCE(): PKCEPair {
  // Generate cryptographically secure 32 random bytes
  const buffer = crypto.randomBytes(32);
  // Base64 URL-encode to produce a 43-character string
  const codeVerifier = buffer.toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');

  // Compute SHA-256 hash
  const hash = crypto.createHash('sha256').update(codeVerifier).digest();

  // Base64 URL-encode the hash
  const codeChallenge = hash.toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=/g, '');

  return { codeVerifier, codeChallenge };
}

export function getAuthorizationUrl(state: string): string {
  const clientKey = process.env.TIKTOK_CLIENT_KEY || process.env.TIKTOK_CLIENT_ID || '';
  const redirectUri = process.env.TIKTOK_REDIRECT_URI || getCallbackUrl('tiktok');

  const { codeVerifier, codeChallenge } = generatePKCE();

  // Encrypt the code_verifier and embed it into the state parameter
  const encryptedVerifier = encrypt(codeVerifier);
  const secureState = `${state}||${encryptedVerifier}`;

  const params = new URLSearchParams({
    client_key: clientKey,
    scope: 'user.info.basic,user.info.profile,user.info.stats,video.upload,video.publish',
    response_type: 'code',
    redirect_uri: redirectUri,
    state: secureState,
    code_challenge: codeChallenge,
    code_challenge_method: 'S256',
  });

  console.log('[TikTok OAuth] Generating auth URL with PKCE. Secure state length:', secureState.length);
  return `https://www.tiktok.com/v2/auth/authorize/?${params.toString()}`;
}

export interface OAuthResult {
  success: boolean;
  error?: string;
  account?: any;
}

export async function handleCallback(code: string, state: string, userId: string): Promise<OAuthResult> {
  const clientKey = process.env.TIKTOK_CLIENT_KEY || process.env.TIKTOK_CLIENT_ID;
  const clientSecret = process.env.TIKTOK_CLIENT_SECRET;

  if (!clientKey || !clientSecret) {
    return { success: false, error: 'TikTok system variables TIKTOK_CLIENT_KEY or TIKTOK_CLIENT_SECRET must be configured.' };
  }

  const redirectUri = process.env.TIKTOK_REDIRECT_URI || getCallbackUrl('tiktok');

  // Extract and decrypt the PKCE code_verifier from the state parameter
  let codeVerifier = '';
  try {
    const parts = state.split('||');
    if (parts.length >= 2) {
      const encryptedVerifier = parts[1];
      codeVerifier = decrypt(encryptedVerifier);
      console.log('[TikTok OAuth] Successfully decrypted PKCE code verifier from state.');
    } else {
      console.warn('[TikTok OAuth] PKCE encrypted verifier not found in state string.');
    }
  } catch (err: any) {
    console.error('[TikTok OAuth] Exception while decrypting code_verifier from state:', err);
  }

  if (!codeVerifier) {
    console.error('[TikTok OAuth] PKCE verification failed. Code verifier is missing or decrypt failed. State:', state);
    return {
      success: false,
      error: 'PKCE verification failed: TikTok requires a valid code_verifier which was missing or could not be decrypted.',
    };
  }

  try {
    console.log('[TikTok OAuth] Exchanging auth code for token pair with PKCE. Redirect URI:', redirectUri);
    // 1. Exchange grant code for token payload
    const tokenResponse = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_key: clientKey,
        client_secret: clientSecret,
        code,
        grant_type: 'authorization_code',
        redirect_uri: redirectUri,
        code_verifier: codeVerifier,
      }),
    });

    if (!tokenResponse.ok) {
      const errText = await tokenResponse.text();
      console.error('[TikTok OAuth Token Error]', errText);
      return { success: false, error: `Token handshake rejected: ${errText}` };
    }

    const tokenData = await tokenResponse.json();
    const access_token = tokenData.access_token || tokenData.data?.access_token;
    const refresh_token = tokenData.refresh_token || tokenData.data?.refresh_token;
    const expires_in = tokenData.expires_in || tokenData.data?.expires_in;
    const open_id = tokenData.open_id || tokenData.data?.open_id;
    const scope = tokenData.scope || tokenData.data?.scope;

    if (!access_token) {
      return { success: false, error: 'Failed to obtain access_token from TikTok token handshake response.' };
    }

    // 2. Fetch TikTok Profile metadata + stats
    let platformAccountId = open_id || '';
    let accountName = 'TikTok Creator';
    let displayName = 'TikTok User';
    let avatarUrl = '';
    let bio = '';
    let isVerified = false;
    let followingCount = 0;
    let followersCount = 0;
    let likesCount = 0;
    let videoCount = 0;
    let profileDeepLink = '';

    try {
      const fields = 'open_id,display_name,avatar_url,username,bio_description,is_verified,follower_count,following_count,likes_count,video_count,profile_deep_link';
      console.log('[TikTok OAuth] Querying user details with fields:', fields);
      const profileResponse = await fetch(`https://open.tiktokapis.com/v2/user/info/?fields=${fields}`, {
        headers: {
          'Authorization': `Bearer ${access_token}`,
        },
      });

      if (profileResponse.ok) {
        const pResult = await profileResponse.json();
        console.log('[TikTok OAuth Profile Success]', JSON.stringify(pResult));
        const user = pResult?.data?.user;
        if (user) {
          platformAccountId = user.open_id || platformAccountId;
          accountName = user.username || user.display_name || 'TikTok User';
          displayName = user.display_name || 'TikTok User';
          avatarUrl = user.avatar_url || '';
          bio = user.bio_description || '';
          isVerified = !!user.is_verified;
          followingCount = typeof user.following_count === 'number' ? user.following_count : parseInt(user.following_count || '0', 10);
          followersCount = typeof user.follower_count === 'number' ? user.follower_count : parseInt(user.follower_count || '0', 10);
          likesCount = typeof user.likes_count === 'number' ? user.likes_count : parseInt(user.likes_count || '0', 10);
          videoCount = typeof user.video_count === 'number' ? user.video_count : parseInt(user.video_count || '0', 10);
          profileDeepLink = user.profile_deep_link || '';
        } else {
          console.error('[TikTok OAuth Profile error Envelope]', JSON.stringify(pResult?.error));
        }
      } else {
        const errText = await profileResponse.text();
        console.error('[TikTok OAuth Profile fetch error status]', profileResponse.status, errText);
      }
    } catch (apiErr) {
      console.warn('[TikTok OAuth] Userinfo fetch warning:', apiErr);
    }

    if (!platformAccountId) {
      return { success: false, error: 'Failed to extract TikTok open_id or account identity.' };
    }

    // Calculate expiration datetime (TikTok access tokens last ~24 hours by default)
    const expiresAt = expires_in ? new Date(Date.now() + expires_in * 1000) : new Date(Date.now() + 24 * 60 * 60 * 1000);
    const scopesList = scope ? scope.split(',') : ['user.info.basic'];

    // 3. Encrypt access/refresh secrets
    const secureAccess = encrypt(access_token);
    const secureRefresh = refresh_token ? encrypt(refresh_token) : null;

    const id = `sa_${userId}_tiktok_${platformAccountId}`;

    // 4. Save/update to Database
    let totalViewCount = 0;
    if (scopesList.some((s: string) => s.trim() === 'video.list')) {
      try {
        const listRes = await fetch('https://open.tiktokapis.com/v2/video/list/?fields=id,view_count', {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ max_count: 20 }),
        });
        if (listRes.ok) {
          const listJson = await listRes.json();
          const videos = listJson?.data?.videos;
          if (Array.isArray(videos)) {
            totalViewCount = videos.reduce((sum: number, v: any) => sum + (Number(v.view_count) || 0), 0);
          }
        }
      } catch (vErr) {
        console.warn('[TikTok OAuth] Optional video.list view count fetch skipped:', vErr);
      }
    }

    const matchedAccount = {
      id,
      userId,
      platform: 'tiktok',
      platformAccountId,
      accountName,
      displayName,
      avatarUrl,
      accessToken: secureAccess,
      refreshToken: secureRefresh,
      expiresAt,
      isConnected: true,
      scopes: scopesList,
      customUrl: accountName ? `@${accountName.replace(/^@/, '')}` : null,
      bio,
      isVerified,
      followingCount,
      followersCount,
      likesCount,
      videoCount: String(videoCount),
      viewCount: String(totalViewCount),
      profileDeepLink,
    };

    await db
      .insert(socialAccounts)
      .values(matchedAccount)
      .onConflictDoUpdate({
        target: socialAccounts.id,
        set: {
          accountName,
          displayName,
          avatarUrl,
          accessToken: secureAccess,
          ...(secureRefresh ? { refreshToken: secureRefresh } : {}),
          expiresAt,
          isConnected: true,
          scopes: scopesList,
          customUrl: accountName ? `@${accountName.replace(/^@/, '')}` : null,
          bio,
          isVerified,
          followingCount,
          followersCount,
          likesCount,
          videoCount: String(videoCount),
          ...(totalViewCount > 0 ? { viewCount: String(totalViewCount) } : {}),
          profileDeepLink,
        },
      });

    return { success: true, account: matchedAccount };
  } catch (err: any) {
    console.error('[TikTok OAuth Callback Exception]', err);
    return { success: false, error: err?.message || 'Unexpected TikTok callback exchange exception.' };
  }
}

export async function refreshAccessToken(accountId: string): Promise<string> {
  const [account] = await db
    .select()
    .from(socialAccounts)
    .where(eq(socialAccounts.id, accountId));

  if (!account) {
    throw new Error('TikTok account record not found in database.');
  }

  const clientKey = process.env.TIKTOK_CLIENT_KEY || process.env.TIKTOK_CLIENT_ID || '';
  const clientSecret = process.env.TIKTOK_CLIENT_SECRET || '';

  if (!clientKey || !clientSecret) {
    throw new Error('TikTok TIKTOK_CLIENT_KEY and TIKTOK_CLIENT_SECRET must be configured.');
  }

  const now = new Date();
  const bufferTime = 5 * 60 * 1000; // 5 minute safety threshold
  if (account.expiresAt && account.expiresAt.getTime() > now.getTime() + bufferTime) {
    return decrypt(account.accessToken);
  }

  if (!account.refreshToken) {
    throw new Error('No refresh token exists to perform TikTok access token renewal.');
  }

  const decryptedRefresh = decrypt(account.refreshToken);
  console.log('[TikTok Token Refresh] Exchanging refresh token for account:', accountId);

  const tokenResponse = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      client_key: clientKey,
      client_secret: clientSecret,
      grant_type: 'refresh_token',
      refresh_token: decryptedRefresh,
    }),
  });

  if (!tokenResponse.ok) {
    const errorBody = await tokenResponse.text();
    console.error('[TikTok Token Refresh Error]', errorBody);
    throw new Error(`Failed to refresh TikTok access token: ${errorBody}`);
  }

  const tokenData = await tokenResponse.json();
  const access_token = tokenData.access_token || tokenData.data?.access_token;
  const refresh_token = tokenData.refresh_token || tokenData.data?.refresh_token;
  const expires_in = tokenData.expires_in || tokenData.data?.expires_in;

  if (!access_token) {
    throw new Error('TikTok token refresh endpoint returned an empty access_token field.');
  }

  const secureAccess = encrypt(access_token);
  const secureRefresh = refresh_token ? encrypt(refresh_token) : account.refreshToken;
  const expiresAt = expires_in ? new Date(Date.now() + expires_in * 1000) : new Date(Date.now() + 24 * 60 * 60 * 1000);

  await db
    .update(socialAccounts)
    .set({
      accessToken: secureAccess,
      refreshToken: secureRefresh,
      expiresAt,
    })
    .where(eq(socialAccounts.id, accountId));

  console.log('[TikTok Token Refresh] Successfully updated database tokens.');
  return access_token;
}

export async function refreshAccountStats(accountId: string): Promise<any> {
  const [account] = await db
    .select()
    .from(socialAccounts)
    .where(eq(socialAccounts.id, accountId));

  if (!account) {
    throw new Error('TikTok account record not found in database.');
  }

  const accessToken = await refreshAccessToken(accountId);

  const fields = 'open_id,display_name,avatar_url,username,bio_description,is_verified,follower_count,following_count,likes_count,video_count,profile_deep_link';
  const profileResponse = await fetch(`https://open.tiktokapis.com/v2/user/info/?fields=${fields}`, {
    headers: {
      'Authorization': `Bearer ${accessToken}`,
    },
  });

  if (!profileResponse.ok) {
    const errText = await profileResponse.text();
    throw new Error(`Failed to refresh stats from TikTok API: ${errText}`);
  }

  const pResult = await profileResponse.json();
  const user = pResult?.data?.user;
  if (!user) {
    throw new Error('Empty user object returned from profile stats fetch.');
  }

  const accountName = user.username || user.display_name || account.accountName;
  const displayName = user.display_name || account.displayName;
  const avatarUrl = user.avatar_url || account.avatarUrl;
  const bio = user.bio_description || account.bio;
  const isVerified = typeof user.is_verified === 'boolean' ? user.is_verified : account.isVerified;
  const followingCount = typeof user.following_count === 'number' ? user.following_count : parseInt(user.following_count || '0', 10);
  const followersCount = typeof user.follower_count === 'number' ? user.follower_count : parseInt(user.follower_count || '0', 10);
  const likesCount = typeof user.likes_count === 'number' ? user.likes_count : parseInt(user.likes_count || '0', 10);
  const videoCount = typeof user.video_count === 'number' ? user.video_count : parseInt(user.video_count || '0', 10);
  const profileDeepLink = user.profile_deep_link || account.profileDeepLink;

  // Safely attempt real video views aggregation when video.list scope is permitted
  let totalViewCount = parseInt(account.viewCount || '0', 10) || 0;
  const hasVideoListScope = Array.isArray(account.scopes) && account.scopes.some((s) => s.trim() === 'video.list');
  if (hasVideoListScope) {
    try {
      const listRes = await fetch('https://open.tiktokapis.com/v2/video/list/?fields=id,view_count', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ max_count: 20 }),
      });
      if (listRes.ok) {
        const listJson = await listRes.json();
        const videos = listJson?.data?.videos;
        if (Array.isArray(videos)) {
          totalViewCount = videos.reduce((sum: number, v: any) => sum + (Number(v.view_count) || 0), 0);
        }
      }
    } catch (vErr) {
      console.warn('[TikTok Stats Refresh] Optional video.list view fetch skipped:', vErr);
    }
  }

  await db
    .update(socialAccounts)
    .set({
      accountName,
      displayName,
      customUrl: accountName ? `@${accountName.replace(/^@/, '')}` : account.customUrl,
      avatarUrl,
      bio,
      isVerified,
      followingCount,
      followersCount,
      likesCount,
      videoCount: String(videoCount),
      viewCount: String(totalViewCount),
      profileDeepLink,
    })
    .where(eq(socialAccounts.id, accountId));

  console.log('[TikTok Stats Refresh] Successfully refreshed statistics for username:', accountName);
  return {
    accountName,
    displayName,
    avatarUrl,
    bio,
    isVerified,
    followingCount,
    followersCount,
    likesCount,
    videoCount,
    viewCount: totalViewCount,
    profileDeepLink,
  };
}
