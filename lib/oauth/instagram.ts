import { getCallbackUrl } from './config';
import { encrypt } from './crypto';
import { db } from '../db';
import { socialAccounts } from '../db/schema';

export function getAuthorizationUrl(state: string): string {
  const clientId = process.env.FACEBOOK_APP_ID || process.env.FACEBOOK_CLIENT_ID || '';
  const redirectUri = getCallbackUrl('instagram');
  const apiVersion = process.env.META_API_VERSION || 'v27.0';
  const scopes = (
    process.env.META_OAUTH_SCOPES ||
    'pages_manage_posts,pages_read_engagement,pages_show_list,pages_manage_engagement,instagram_basic,instagram_content_publish,instagram_manage_comments,public_profile'
  ).trim();

  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    state: state,
    scope: scopes,
    response_type: 'code',
  });

  return `https://www.facebook.com/${apiVersion}/dialog/oauth?${params.toString()}`;
}

export interface OAuthResult {
  success: boolean;
  error?: string;
  account?: any;
}

export async function handleCallback(code: string, state: string, userId: string): Promise<OAuthResult> {
  const clientId = process.env.INSTAGRAM_CLIENT_ID;
  const clientSecret = process.env.INSTAGRAM_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return { success: false, error: 'Instagram system variables INSTAGRAM_CLIENT_ID or INSTAGRAM_CLIENT_SECRET must be configured.' };
  }

  const redirectUri = getCallbackUrl('instagram');

  try {
    // 1. Exchange grant code for token payload
    const tokenResponse = await fetch('https://api.instagram.com/oauth/access_token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'authorization_code',
        redirect_uri: redirectUri,
        code,
      }),
    });

    if (!tokenResponse.ok) {
      const errText = await tokenResponse.text();
      return { success: false, error: `Token handshake rejected: ${errText}` };
    }

    const tokenData = await tokenResponse.json();
    const { access_token, user_id } = tokenData;

    // 2. Fetch instagram profile metadata
    let accountName = `Instagram User ${user_id}`;
    let avatarUrl = '';
    const platformAccountId = user_id.toString();

    try {
      const profileResponse = await fetch(`https://graph.instagram.com/me?fields=id,username&access_token=${access_token}`);
      if (profileResponse.ok) {
        const profileData = await profileResponse.json();
        if (profileData.username) {
          accountName = `@${profileData.username}`;
        }
      }
    } catch (profErr) {
      console.warn('[Instagram OAuth] Profile fetch warning:', profErr);
    }

    // Calculcate expiration (Instagram token defaults to 1 hr for short-lived, or can be exchanged, but basic display token is short/long)
    const expiresAt = new Date(Date.now() + 60 * 60 * 1000); // 1 hour safety threshold
    const scopesList = ['instagram_graph_user_profile'];

    // 3. Encrypt access/refresh secrets
    const secureAccess = encrypt(access_token);

    const id = `sa_${userId}_instagram_${platformAccountId}`;

    // 4. Save/update to Database
    const matchedAccount = {
      id,
      userId,
      platform: 'instagram',
      platformAccountId,
      accountName,
      avatarUrl,
      accessToken: secureAccess,
      refreshToken: null,
      expiresAt,
      isConnected: true,
      scopes: scopesList,
    };

    await db
      .insert(socialAccounts)
      .values(matchedAccount)
      .onConflictDoUpdate({
        target: socialAccounts.id,
        set: {
          accountName,
          accessToken: secureAccess,
          expiresAt,
          isConnected: true,
        },
      });

    return { success: true, account: matchedAccount };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Unexpected Instagram callback exchange exception.' };
  }
}
