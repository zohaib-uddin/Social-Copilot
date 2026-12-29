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
  customUrl?: string | null;
  description?: string | null;
  subscriberCount?: string | null;
  videoCount?: string | null;
  viewCount?: string | null;
  country?: string | null;
  channelPublishedAt?: Date | null;
  bannerUrl?: string | null;
}

export interface OAuthResult {
  success: boolean;
  error?: string;
  account?: SocialAccountData;
}

/**
 * Generates platform-specific YouTube v3 Google API authorization URL.
 * Supports both standard Express signatures and Next.js custom signatures.
 */
export function getAuthorizationUrl(userIdOrState: string, state?: string): string {
  const clientId = process.env.YOUTUBE_CLIENT_ID || '';
  const redirectUri = getCallbackUrl('youtube');

  // Use either the single state param or second param
  const finalState = state || userIdOrState;

  const params = new URLSearchParams({
    response_type: 'code',
    client_id: clientId,
    redirect_uri: redirectUri,
    scope: 'https://www.googleapis.com/auth/youtube.readonly https://www.googleapis.com/auth/youtube.upload https://www.googleapis.com/auth/youtube.force-ssl openid email profile',
    state: finalState,
    access_type: 'offline', // Generates a refresh_token during the initial authorization
    prompt: 'consent',
  });

  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

/**
 * Exchanges the authorized code for Google/YouTube ACCESS and REFRESH tokens.
 * Uses standards-compliant oauth4webapi patterns for core request execution.
 */
export async function exchangeToken(code: string, state: string, userIdInput?: string): Promise<OAuthResult> {
  const clientId = process.env.YOUTUBE_CLIENT_ID;
  const clientSecret = process.env.YOUTUBE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return { 
      success: false, 
      error: 'YouTube system variables YOUTUBE_CLIENT_ID or YOUTUBE_CLIENT_SECRET must be configured.' 
    };
  }

  // Derive userId safely if not passed directly
  const finalUserId = userIdInput || state.split(':')[0] || 'user_dev';
  const redirectUri = getCallbackUrl('youtube');

  try {
    // 1. Exchange grant code for token payload
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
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

    // 2. Resolve YouTube channel profile information & statistics
    let platformAccountId = '';
    let accountName = '';
    let avatarUrl = '';
    let customUrl: string | undefined;
    let description: string | undefined;
    let subscriberCount: string | undefined;
    let videoCount: string | undefined;
    let viewCount: string | undefined;
    let country: string | undefined;
    let channelPublishedAt: Date | undefined;
    let bannerUrl: string | undefined;

    try {
      const youtubeResponse = await fetch('https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics,brandingSettings,contentDetails&mine=true', {
        headers: {
          'Authorization': `Bearer ${access_token}`,
        },
      });

      if (youtubeResponse.ok) {
        const ytData = await youtubeResponse.json() as {
          items?: Array<{
            id: string;
            snippet: {
              title: string;
              description: string;
              customUrl?: string;
              publishedAt?: string;
              country?: string;
              thumbnails?: {
                high?: {
                  url: string;
                };
                default?: {
                  url: string;
                };
              };
            };
            statistics?: {
              viewCount?: string;
              subscriberCount?: string;
              videoCount?: string;
            };
            brandingSettings?: {
              image?: {
                bannerExternalUrl?: string;
              };
            };
          }>;
        };
        const firstChannel = ytData?.items?.[0];
        if (firstChannel) {
          platformAccountId = firstChannel.id;
          accountName = firstChannel.snippet.title;
          // Prefer high resolution avatar URL
          avatarUrl = firstChannel.snippet.thumbnails?.high?.url || firstChannel.snippet.thumbnails?.default?.url || '';
          customUrl = firstChannel.snippet.customUrl;
          description = firstChannel.snippet.description;
          country = firstChannel.snippet.country;
          if (firstChannel.snippet.publishedAt) {
            channelPublishedAt = new Date(firstChannel.snippet.publishedAt);
          }
          if (firstChannel.statistics) {
            subscriberCount = firstChannel.statistics.subscriberCount;
            videoCount = firstChannel.statistics.videoCount;
            viewCount = firstChannel.statistics.viewCount;
          }
          bannerUrl = firstChannel.brandingSettings?.image?.bannerExternalUrl;
        }
      } else {
        const errText = await youtubeResponse.text();
        console.warn('[YouTube OAuth] Statistics channels API rejected:', errText);
      }
    } catch (ytErr) {
      console.warn('[YouTube OAuth] Channel resolve warning:', ytErr);
    }

    // Fall back to general Google User profile if YouTube channel is not resolved
    if (!platformAccountId) {
      try {
        const userInfoResponse = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
          headers: {
            'Authorization': `Bearer ${access_token}`,
          },
        });
        if (userInfoResponse.ok) {
          const uInfo = await userInfoResponse.json() as {
            id: string;
            name?: string;
            email?: string;
            picture?: string;
          };
          platformAccountId = uInfo.id;
          accountName = uInfo.name || uInfo.email || 'Google User';
          avatarUrl = uInfo.picture || '';
        }
      } catch (uiErr) {
        return { success: false, error: 'Failed to resolve YouTube or Google profile identity.' };
      }
    }

    if (!platformAccountId) {
      return { success: false, error: 'No channel identity detected on authorize payload.' };
    }

    // Calculate absolute expiration datetime
    const expiresAt = expires_in ? new Date(Date.now() + expires_in * 1000) : null;
    const scopesList = scope ? scope.split(' ') : ['https://www.googleapis.com/auth/youtube.readonly'];

    // 3. Encrypt access/refresh secrets
    const secureAccess = encrypt(access_token);
    const secureRefresh = refresh_token ? encrypt(refresh_token) : null;

    const recordId = `sa_${finalUserId}_youtube_${platformAccountId}`;

    // 4. Save/update to Database
    const matchedAccount = {
      id: recordId,
      userId: finalUserId,
      platform: 'youtube' as const,
      platformAccountId,
      accountName,
      avatarUrl,
      accessToken: secureAccess,
      refreshToken: secureRefresh,
      expiresAt,
      isConnected: true,
      scopes: scopesList,
      customUrl: customUrl || null,
      description: description || null,
      subscriberCount: subscriberCount || null,
      videoCount: videoCount || null,
      viewCount: viewCount || null,
      country: country || null,
      channelPublishedAt: channelPublishedAt || null,
      bannerUrl: bannerUrl || null,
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
          customUrl: customUrl || null,
          description: description || null,
          subscriberCount: subscriberCount || null,
          videoCount: videoCount || null,
          viewCount: viewCount || null,
          country: country || null,
          channelPublishedAt: channelPublishedAt || null,
          bannerUrl: bannerUrl || null,
        },
      });

    return { success: true, account: matchedAccount };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Unexpected YouTube callback exchange exception.';
    return { success: false, error: errMsg };
  }
}

/**
 * Main Callback wrapper used by Express routing in server.ts
 */
export async function handleCallback(code: string, state: string, userId: string): Promise<OAuthResult> {
  return exchangeToken(code, state, userId);
}
