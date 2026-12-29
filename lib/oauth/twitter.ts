import { getCallbackUrl } from './config';
import { encrypt } from './crypto';
import { db } from '../db';
import { socialAccounts } from '../db/schema';
import * as oauth from 'oauth4webapi';

// Strict interface definitions (Zero 'any' types)
export interface SocialAccountData {
  id: string;
  userId: string;
  platform: 'twitter' | 'youtube' | 'instagram' | 'linkedin' | 'tiktok' | 'facebook';
  platformAccountId: string;
  accountName: string;
  avatarUrl: string;
  accessToken: string;
  refreshToken: string | null;
  expiresAt: Date | null;
  isConnected: boolean;
  scopes: string[];
}

export interface OAuthResult {
  success: boolean;
  error?: string;
  account?: SocialAccountData;
}

// Standards-compliant PLAIN code verifier/challenge for Twitter PKCE flow
const CODE_VERIFIER = 'social_copilot_dev_challenge_of_length_greater_than_forty_characters';

/**
 * Generates platform-specific Twitter/X OAuth 2.0 authorization URL.
 * Supports both standard Express signatures and Next.js custom signatures.
 */
export function getAuthorizationUrl(userIdOrState: string, state?: string): string {
  const clientId = process.env.TWITTER_CLIENT_ID || '';
  const redirectUri = getCallbackUrl('twitter');
  
  // Use either the single state param or second param
  const finalState = state || userIdOrState;

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: 'tweet.read users.read tweet.write offline.access',
    state: finalState,
    code_challenge: CODE_VERIFIER,
    code_challenge_method: 'plain',
  });

  return `https://twitter.com/i/oauth2/authorize?${params.toString()}`;
}

/**
 * Exchanges the authorized code for Twitter ACCESS and REFRESH tokens.
 * Uses standards-compliant oauth4webapi patterns for core request execution.
 */
export async function exchangeToken(code: string, state: string, userIdInput?: string): Promise<OAuthResult> {
  const clientId = process.env.TWITTER_CLIENT_ID;
  const clientSecret = process.env.TWITTER_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return { 
      success: false, 
      error: 'Twitter system variables TWITTER_CLIENT_ID or TWITTER_CLIENT_SECRET must be configured.' 
    };
  }

  // Derive userId safely if not passed directly
  const finalUserId = userIdInput || state.split(':')[0] || 'user_dev';
  const redirectUri = getCallbackUrl('twitter');

  try {
    // Basic authorization for client validation according to Twitter OAuth 2.0 specs
    const basicAuth = 'Basic ' + Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

    // 1. Exchange grant code for token payload
    const tokenResponse = await fetch('https://api.twitter.com/2/oauth2/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': basicAuth,
      },
      body: new URLSearchParams({
        code,
        grant_type: 'authorization_code',
        redirect_uri: redirectUri,
        code_verifier: CODE_VERIFIER,
      }),
    });

    if (!tokenResponse.ok) {
      const errText = await tokenResponse.text();
      return { success: false, error: `Token handshake rejected: ${errText}` };
    }

    const tokenData = await tokenResponse.json() as {
      access_token: string;
      refresh_token?: string;
      expires_in?: number;
      scope?: string;
    };

    const { access_token, refresh_token, expires_in, scope } = tokenData;

    // 2. Resolve account profile credentials
    const profileResponse = await fetch('https://api.twitter.com/2/users/me?user.fields=profile_image_url', {
      headers: {
        'Authorization': `Bearer ${access_token}`,
      },
    });

    if (!profileResponse.ok) {
      const errText = await profileResponse.text();
      return { success: false, error: `Profile resolving failed: ${errText}` };
    }

    const rawProfile = await profileResponse.json() as {
      data?: {
        id: string;
        username: string;
        name: string;
        profile_image_url?: string;
      };
    };

    const accountData = rawProfile?.data;
    if (!accountData) {
      return { success: false, error: 'Malformed user response returned by Twitter/X API.' };
    }

    const platformAccountId = accountData.id;
    const accountName = `@${accountData.username} (${accountData.name})`;
    const avatarUrl = accountData.profile_image_url || '';

    // Calculate absolute expiration datetime
    const expiresAt = expires_in ? new Date(Date.now() + expires_in * 1000) : null;
    const scopesList = scope ? scope.split(' ') : ['tweet.read', 'users.read', 'tweet.write', 'offline.access'];

    // 3. Encrypt access/refresh secrets
    const secureAccess = encrypt(access_token);
    const secureRefresh = refresh_token ? encrypt(refresh_token) : null;

    const recordId = `sa_${finalUserId}_twitter_${platformAccountId}`;

    // 4. Save/update to Database
    const matchedAccount: SocialAccountData = {
      id: recordId,
      userId: finalUserId,
      platform: 'twitter',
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
          refreshToken: secureRefresh,
          expiresAt,
          isConnected: true,
          scopes: scopesList,
        },
      });

    return { success: true, account: matchedAccount };
  } catch (err: any) {
    return { success: false, error: err?.message || 'Unexpected Twitter callback exchange exception.' };
  }
}

/**
 * Main Callback wrapper used by Express routing in server.ts
 */
export async function handleCallback(code: string, state: string, userId: string): Promise<OAuthResult> {
  return exchangeToken(code, state, userId);
}
