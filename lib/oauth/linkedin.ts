import { getCallbackUrl } from './config';
import { encrypt } from './crypto';
import { db } from '../db';
import { socialAccounts } from '../db/schema';

export function getAuthorizationUrl(state: string): string {
  const clientId = process.env.LINKEDIN_CLIENT_ID || '';
  const redirectUri = getCallbackUrl('linkedin');

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: redirectUri,
    state: state,
    scope: 'openid profile email',
  });

  return `https://www.linkedin.com/oauth/v2/authorization?${params.toString()}`;
}

export interface OAuthResult {
  success: boolean;
  error?: string;
  account?: any;
}

export async function handleCallback(code: string, state: string, userId: string): Promise<OAuthResult> {
  const clientId = process.env.LINKEDIN_CLIENT_ID;
  const clientSecret = process.env.LINKEDIN_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return { success: false, error: 'LinkedIn system variables LINKEDIN_CLIENT_ID or LINKEDIN_CLIENT_SECRET must be configured.' };
  }

  const redirectUri = getCallbackUrl('linkedin');

  try {
    // 1. Exchange grant code for token payload
    const tokenResponse = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
        client_id: clientId,
        client_secret: clientSecret,
      }),
    });

    if (!tokenResponse.ok) {
      const errText = await tokenResponse.text();
      return { success: false, error: `Token handshake rejected: ${errText}` };
    }

    const tokenData = await tokenResponse.json();
    const { access_token, refresh_token, expires_in, scope } = tokenData;

    // 2. Fetch LinkedIn openid profile info
    const profileResponse = await fetch('https://api.linkedin.com/v2/userinfo', {
      headers: {
        'Authorization': `Bearer ${access_token}`,
      },
    });

    if (!profileResponse.ok) {
      const errText = await profileResponse.text();
      return { success: false, error: `Profile query failed: ${errText}` };
    }

    const profileData = await profileResponse.json();
    const platformAccountId = profileData.sub;
    const accountName = profileData.name || 'LinkedIn User';
    const avatarUrl = profileData.picture || '';

    if (!platformAccountId) {
      return { success: false, error: 'Failed to extract OpenID subject from userinfo response.' };
    }

    // Calculate absolute expiration datetime (LinkedIn tokens usually live 60 days)
    const expiresAt = expires_in ? new Date(Date.now() + expires_in * 1000) : new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);
    const scopesList = scope ? scope.split(' ') : ['openid', 'profile', 'email'];

    // 3. Encrypt access/refresh secrets
    const secureAccess = encrypt(access_token);
    const secureRefresh = refresh_token ? encrypt(refresh_token) : null;

    const id = `sa_${userId}_linkedin_${platformAccountId}`;

    // 4. Save/update to Database
    const matchedAccount = {
      id,
      userId,
      platform: 'linkedin',
      platformAccountId,
      accountName,
      avatarUrl,
      accessToken: secureAccess,
      refreshToken: secureRefresh,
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
          ...(secureRefresh ? { refreshToken: secureRefresh } : {}),
          expiresAt,
          isConnected: true,
          scopes: scopesList,
        },
      });

    return { success: true, account: matchedAccount };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Unexpected LinkedIn callback exchange exception.' };
  }
}
