import { getCallbackUrl } from './config';
import { encrypt } from './crypto';
import { db } from '../db';
import { socialAccounts } from '../db/schema';

export function getFacebookRedirectUri(): string {
  const envOverride = (process.env.META_OAUTH_REDIRECT_URI || '').trim().replace(/\/+$/, '');
  return envOverride || getCallbackUrl('facebook');
}

export function getAuthorizationUrl(state: string): string {
  const clientId = (process.env.FACEBOOK_APP_ID || process.env.FACEBOOK_CLIENT_ID || '').trim();
  const redirectUri = getFacebookRedirectUri();
  const apiVersion = (process.env.META_API_VERSION || 'v27.0').trim();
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
  const clientId = (process.env.FACEBOOK_APP_ID || process.env.FACEBOOK_CLIENT_ID || '').trim();
  const clientSecret = (process.env.FACEBOOK_APP_SECRET || process.env.FACEBOOK_CLIENT_SECRET || '').trim();

  if (!clientId || !clientSecret) {
    return { success: false, error: 'Facebook system variables FACEBOOK_APP_ID / FACEBOOK_CLIENT_ID or FACEBOOK_APP_SECRET / FACEBOOK_CLIENT_SECRET must be configured.' };
  }

  const redirectUri = getFacebookRedirectUri();
  const apiVersion = (process.env.META_API_VERSION || 'v27.0').trim();

  try {
    // 1. Exchange grant code for token payload
    const tokenResponse = await fetch(`https://graph.facebook.com/${apiVersion}/oauth/access_token`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        code,
      }),
    });

    if (!tokenResponse.ok) {
      const errText = await tokenResponse.text();
      return { success: false, error: `Token handshake rejected: ${errText}` };
    }

    const tokenData = await tokenResponse.json();
    const { access_token, expires_in } = tokenData;

    // 2. Query Facebook profile
    const profileResponse = await fetch(`https://graph.facebook.com/${apiVersion}/me?fields=id,name,picture.type(large)&access_token=${access_token}`);
    
    if (!profileResponse.ok) {
      const errText = await profileResponse.text();
      return { success: false, error: `Profile query failed: ${errText}` };
    }

    const profileData = await profileResponse.json();
    const platformAccountId = profileData.id;
    const accountName = profileData.name || 'Facebook Profile';
    const avatarUrl = profileData.picture?.data?.url || '';

    // Calculate expiration datetime (Facebook standard is ~60 days, we compute from expires_in)
    const expiresAt = expires_in ? new Date(Date.now() + expires_in * 1000) : new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);
    const scopesList = ['public_profile', 'email'];

    // 3. Encrypt access credentials
    const secureAccess = encrypt(access_token);

    const id = `sa_${userId}_facebook_${platformAccountId}`;

    // 4. Save/update to Database
    const matchedAccount = {
      id,
      userId,
      platform: 'facebook',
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
          avatarUrl,
          accessToken: secureAccess,
          expiresAt,
          isConnected: true,
          scopes: scopesList,
        },
      });

    return { success: true, account: matchedAccount };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Unexpected Facebook callback exchange exception.' };
  }
}
