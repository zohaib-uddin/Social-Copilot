import { inngest } from './client';
import { db } from '../db';
import { posts, postTargets, socialAccounts, autoCommentRules, autoCommentLogs, autoCommentSettings, autoReplyRules, commentLogs } from '../db/schema';
import { eq, and, lte } from 'drizzle-orm';
import { decrypt, encrypt } from '../oauth/crypto';
import { publishTweet } from '../platforms/twitter';
import { publishYouTubeCommunityPost, publishYouTubeShort, publishYouTubeLongVideo } from '../platforms/youtube';
import { publishFacebookPost, publishFacebookProfilePost } from '../platforms/facebook';
import { publishInstagramPost } from '../platforms/instagram';
import { publishTikTokVideo } from '../platforms/tiktok';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

import { fetchFacebookComments, replyToFacebookComment } from '../platforms/facebook-comments.ts';
import { fetchInstagramComments, replyToInstagramComment } from '../platforms/instagram-comments.ts';
import { fetchYouTubeComments, replyToYouTubeComment } from '../platforms/youtube-comments.ts';
import { matchKeywords } from '../ai/keyword-matcher.ts';
import { generateAiReply } from '../ai/ai-replies.ts';

/**
 * Helper to dynamically refresh and fetch active OAuth access_token for a connected social account.
 * Implements full token rotation and database encryption.
 */
export async function getOrRefreshAccessToken(
  userId: string,
  platform: 'twitter' | 'youtube' | 'instagram' | 'linkedin' | 'tiktok' | 'facebook' | 'facebook_profile',
  accountId?: string
): Promise<string | null> {
  try {
    // 1. Query connected social account from Neon Postgres
    const accountsList = await db
      .select()
      .from(socialAccounts)
      .where(
        and(
          eq(socialAccounts.userId, userId),
          accountId ? eq(socialAccounts.id, accountId) : eq(socialAccounts.platform, platform),
          eq(socialAccounts.isConnected, true)
        )
      );

    if (accountsList.length === 0) {
      console.warn(`[OAuth Refresh] No active account found for user ${userId} on platform ${platform}`);
      return null;
    }

    const account = accountsList[0];
    const decAccessToken = decrypt(account.accessToken);
    const decRefreshToken = account.refreshToken ? decrypt(account.refreshToken) : null;

    if (platform === 'facebook' || platform === 'instagram' || platform === 'facebook_profile') {
      return decAccessToken;
    }

    // Check if access_token is still valid (5-minute buffer)
    const isExpired = account.expiresAt && account.expiresAt.getTime() - 300000 < Date.now();

    if (!isExpired) {
      return decAccessToken;
    }

    if (!decRefreshToken) {
      console.warn(`[OAuth Refresh] Token expired for user ${userId} on platform ${platform} but no refresh token is stored.`);
      return decAccessToken; // Fallback to raw token just in case
    }

    console.log(`[OAuth Refresh] Executing background token refresh for user ${userId} on ${platform}`);

    if (platform === 'twitter') {
      const clientId = process.env.TWITTER_CLIENT_ID;
      const clientSecret = process.env.TWITTER_CLIENT_SECRET;
      if (!clientId || !clientSecret) {
        throw new Error('Twitter credentials (TWITTER_CLIENT_ID, TWITTER_CLIENT_SECRET) are missing.');
      }

      const basicAuth = 'Basic ' + Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
      const response = await fetch('https://api.twitter.com/2/oauth2/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'Authorization': basicAuth,
        },
        body: new URLSearchParams({
          grant_type: 'refresh_token',
          refresh_token: decRefreshToken,
          client_id: clientId,
        }),
      });

      if (!response.ok) {
        throw new Error(`Twitter refresh failed: ${await response.text()}`);
      }

      const data = await response.json() as {
        access_token: string;
        refresh_token?: string;
        expires_in?: number;
      };

      const encryptedAccess = encrypt(data.access_token);
      const encryptedRefresh = data.refresh_token ? encrypt(data.refresh_token) : account.refreshToken;
      const expiresAt = data.expires_in ? new Date(Date.now() + data.expires_in * 1000) : null;

      await db
        .update(socialAccounts)
        .set({
          accessToken: encryptedAccess,
          refreshToken: encryptedRefresh,
          expiresAt,
        })
        .where(eq(socialAccounts.id, account.id));

      return data.access_token;
    } 
    
    if (platform === 'youtube') {
      const clientId = process.env.YOUTUBE_CLIENT_ID;
      const clientSecret = process.env.YOUTUBE_CLIENT_SECRET;
      if (!clientId || !clientSecret) {
        throw new Error('YouTube credentials (YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET) are missing.');
      }

      const response = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          client_id: clientId,
          client_secret: clientSecret,
          grant_type: 'refresh_token',
          refresh_token: decRefreshToken,
        }),
      });

      if (!response.ok) {
        throw new Error(`YouTube refresh failed: ${await response.text()}`);
      }

      const data = await response.json() as {
        access_token: string;
        refresh_token?: string;
        expires_in?: number;
      };

      const encryptedAccess = encrypt(data.access_token);
      const encryptedRefresh = data.refresh_token ? encrypt(data.refresh_token) : account.refreshToken;
      const expiresAt = data.expires_in ? new Date(Date.now() + data.expires_in * 1000) : null;

      await db
        .update(socialAccounts)
        .set({
          accessToken: encryptedAccess,
          refreshToken: encryptedRefresh,
          expiresAt,
        })
        .where(eq(socialAccounts.id, account.id));

      return data.access_token;
    }

    if (platform === 'tiktok') {
      const clientKey = process.env.TIKTOK_CLIENT_KEY || process.env.TIKTOK_CLIENT_ID;
      const clientSecret = process.env.TIKTOK_CLIENT_SECRET;
      if (!clientKey || !clientSecret) {
        throw new Error('TikTok credentials (TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET) are missing.');
      }

      const response = await fetch('https://open.tiktokapis.com/v2/oauth/token/', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          client_key: clientKey,
          client_secret: clientSecret,
          grant_type: 'refresh_token',
          refresh_token: decRefreshToken,
        }),
      });

      if (!response.ok) {
        throw new Error(`TikTok refresh failed: ${await response.text()}`);
      }

      const rawData = await response.json();
      const access_token = rawData.access_token || rawData.data?.access_token;
      const refresh_token = rawData.refresh_token || rawData.data?.refresh_token;
      const expires_in = rawData.expires_in || rawData.data?.expires_in;

      if (!access_token) {
        throw new Error('TikTok refresh did not return an access token.');
      }

      const encryptedAccess = encrypt(access_token);
      const encryptedRefresh = refresh_token ? encrypt(refresh_token) : account.refreshToken;
      const expiresAt = expires_in ? new Date(Date.now() + expires_in * 1000) : null;

      await db
        .update(socialAccounts)
        .set({
          accessToken: encryptedAccess,
          refreshToken: encryptedRefresh,
          expiresAt,
        })
        .where(eq(socialAccounts.id, account.id));

      return access_token;
    }

    return decAccessToken;
  } catch (err) {
    console.error(`[OAuth Refresh Error] Core token rotation failed for user ${userId} on ${platform}:`, err);
    return null;
  }
}

/**
 * Inngest event subscriber to publish a social campaign post.
 * Triggered by: "post.publish"
 * Handles step-by-step target resolution, refreshes credentials, posts, and synchronizes DB.
 */
/**
 * Publishes a single post_target row directly to its connected social platform API.
 * Used both by Inngest step execution and by the direct Node.js fallback publisher.
 */
export async function publishSinglePostTarget(post: any, target: any) {
  const postId = post.id;

  // 1. Resolve and lookup connected social account for this target
  let targetAccount = null;

  // A. Try matching directly by specific target id (e.g. sa_xxxxx) or target account record platformAccountId
  const matchedDbAccts = await db
    .select()
    .from(socialAccounts)
    .where(
      and(
        eq(socialAccounts.id, target.platform),
        eq(socialAccounts.isConnected, true)
      )
    );

  if (matchedDbAccts.length > 0) {
    targetAccount = matchedDbAccts[0];
  } else {
    // B. Fallback to generic platform lookup (e.g. 'facebook' or 'instagram' as platform string)
    const fallbackDbAccts = await db
      .select()
      .from(socialAccounts)
      .where(
        and(
          eq(socialAccounts.userId, post.userId),
          eq(socialAccounts.platform, target.platform),
          eq(socialAccounts.isConnected, true)
        )
      );
    if (fallbackDbAccts.length > 0) {
      targetAccount = fallbackDbAccts[0];
    }
  }

  if (!targetAccount) {
    await db
      .update(postTargets)
      .set({ status: 'failed' })
      .where(eq(postTargets.id, target.id));
    return { success: false, error: `Destination account for target ${target.platform} could not be resolved.` };
  }

  const activePlatform = targetAccount.platform as 'twitter' | 'youtube' | 'instagram' | 'linkedin' | 'tiktok' | 'facebook' | 'facebook_profile';
  const platformAccountId = targetAccount.platformAccountId;

  // 2. Resolve and rotate tokens safely
  const accessToken = await getOrRefreshAccessToken(post.userId, activePlatform, targetAccount.id);
  if (!accessToken) {
    await db
      .update(postTargets)
      .set({ status: 'failed' })
      .where(eq(postTargets.id, target.id));
    return { success: false, error: 'Unauthorized: No active connected account found or refresh failed.' };
  }

  // 3. Perform publishing request based on target channel specifications
  try {
    if (activePlatform === 'twitter') {
      console.log(`[Publish Job] Disbursing Tweet to Twitter/X for postId: ${postId}`);
      const tweetResult = await publishTweet(accessToken, post.content);

      if (tweetResult.success && tweetResult.platformPostId) {
        await db
          .update(postTargets)
          .set({
            status: 'success',
            platformPostId: tweetResult.platformPostId,
          })
          .where(eq(postTargets.id, target.id));
        return { success: true, platformPostId: tweetResult.platformPostId };
      } else {
        await db
          .update(postTargets)
          .set({ status: 'failed' })
          .where(eq(postTargets.id, target.id));
        return { success: false, error: tweetResult.error || 'Failed to dispatch Tweet.' };
      }
    }

    if (activePlatform === 'youtube') {
      console.log(`[Publish Job] Routing YouTube publish based on postType "${post.postType}" for postId: ${postId}`);

      let videoResult;
      let title = post.content.split('\n')[0] || 'YouTube Video';
      let desc = post.content.split('\n').slice(1).join('\n') || '';
      let tags: string[] = [];
      let categoryId = '22';
      let privacyStatus: 'public' | 'unlisted' | 'private' = 'public';

      if (post.metadataJson) {
        try {
          const m = typeof post.metadataJson === 'string'
            ? JSON.parse(post.metadataJson)
            : (post.metadataJson as any);
          if (m) {
            if (m.title) title = m.title;
            if (m.description) desc = m.description;
            if (Array.isArray(m.tags)) tags = m.tags;
            if (typeof m.categoryId === 'string') categoryId = m.categoryId;
            if (typeof m.privacyStatus === 'string') privacyStatus = m.privacyStatus as any;
          }
        } catch (e) {
          console.warn('Failed to parse metadataJson:', e);
        }
      }

      const lowerMedia = (post.mediaUrl || '').toLowerCase();
      const isImageMedia = /\.(png|jpg|jpeg|webp|gif|svg)(?:\?|$)/i.test(lowerMedia);
      const isVideoMedia =
        !isImageMedia &&
        (/\.(mp4|mov|webm|m4v|avi|mkv)(?:\?|$)/i.test(lowerMedia) ||
          lowerMedia.includes('/video/upload/') ||
          post.postType === 'short' ||
          post.postType === 'video' ||
          post.postType === 'video_post' ||
          post.postType === 'reel');

      const isCommunityOrNonVideo =
        post.postType === 'community' ||
        post.postType === 'community_post' ||
        post.postType === 'text_post' ||
        post.postType === 'post' ||
        !post.mediaUrl ||
        isImageMedia ||
        !isVideoMedia;

      if (isCommunityOrNonVideo) {
        videoResult = await publishYouTubeCommunityPost(accessToken, post.content, post.mediaUrl || undefined);
      } else if (post.postType === 'short' || (post.postType === 'video_post' && (post.videoDuration || 0) <= 60)) {
        if (!post.mediaUrl) {
          videoResult = { success: false, error: 'Media URL is strictly required to publish a YouTube Short.' };
        } else {
          videoResult = await publishYouTubeShort(accessToken, post.mediaUrl, title, desc, tags);
        }
      } else {
        // Default to 'video'
        if (!post.mediaUrl) {
          videoResult = { success: false, error: 'A video media file is required to publish a YouTube Video.' };
        } else {
          videoResult = await publishYouTubeLongVideo(
            accessToken,
            post.mediaUrl,
            title,
            desc,
            tags,
            categoryId,
            privacyStatus
          );
        }
      }

      if (videoResult.success && (videoResult.platformPostId || videoResult.videoId || videoResult.postId)) {
        const pid = videoResult.platformPostId || videoResult.videoId || videoResult.postId || '';
        await db
          .update(postTargets)
          .set({
            status: 'success',
            platformPostId: pid,
          })
          .where(eq(postTargets.id, target.id));
        return { success: true, platformPostId: pid };
      } else {
        await db
          .update(postTargets)
          .set({ status: 'failed' })
          .where(eq(postTargets.id, target.id));
        return { success: false, error: videoResult.error || 'Failed to dispatch YouTube response.' };
      }
    }

    if (activePlatform === 'facebook') {
      console.log(`[Publish Job] Disbursing Page Post to Facebook for postId: ${postId}`);
      const fbResult = await publishFacebookPost(post.userId, platformAccountId, post.content, post.mediaUrl, post.postType);

      if (fbResult.success && fbResult.platformPostId) {
        await db
          .update(postTargets)
          .set({
            status: 'success',
            platformPostId: fbResult.platformPostId,
          })
          .where(eq(postTargets.id, target.id));
        return { success: true, platformPostId: fbResult.platformPostId };
      } else {
        await db
          .update(postTargets)
          .set({ status: 'failed' })
          .where(eq(postTargets.id, target.id));
        return { success: false, error: fbResult.error || 'Failed to dispatch Facebook post.' };
      }
    }

    if (activePlatform === 'facebook_profile') {
      console.log(`[Publish Job] Disbursing Profile Post to Facebook Profile for postId: ${postId}`);
      const fbResult = await publishFacebookProfilePost(post.userId, platformAccountId, post.content, post.mediaUrl, post.postType);

      if (fbResult.success && fbResult.platformPostId) {
        await db
          .update(postTargets)
          .set({
            status: 'success',
            platformPostId: fbResult.platformPostId,
          })
          .where(eq(postTargets.id, target.id));
        return { success: true, platformPostId: fbResult.platformPostId };
      } else {
        await db
          .update(postTargets)
          .set({ status: 'failed' })
          .where(eq(postTargets.id, target.id));
        return { success: false, error: fbResult.error || 'Failed to dispatch Facebook profile post.' };
      }
    }

    if (activePlatform === 'instagram') {
      console.log(`[Publish Job] Disbursing Post to Instagram for postId: ${postId}`);
      const igResult = await publishInstagramPost(post.userId, platformAccountId, post.content, post.mediaUrl, post.postType);

      if (igResult.success && igResult.platformPostId) {
        await db
          .update(postTargets)
          .set({
            status: 'success',
            platformPostId: igResult.platformPostId,
          })
          .where(eq(postTargets.id, target.id));
        return { success: true, platformPostId: igResult.platformPostId };
      } else {
        await db
          .update(postTargets)
          .set({ status: 'failed' })
          .where(eq(postTargets.id, target.id));
        return { success: false, error: igResult.error || 'Failed to dispatch Instagram post.' };
      }
    }

    if (activePlatform === 'tiktok') {
      console.log(`[Publish Job] Disbursing Post to TikTok for postId: ${postId}`);
      if (!post.mediaUrl) {
        await db
          .update(postTargets)
          .set({ status: 'failed' })
          .where(eq(postTargets.id, target.id));
        return { success: false, error: 'TikTok only supports video publishes. Missing mediaUrl.' };
      }

      const privacyLevel = (post.metadataJson as any)?.privacy_level || 'PUBLIC_TO_EVERYONE';
      const disableDuet = (post.metadataJson as any)?.disable_duet ?? false;
      const disableComment = (post.metadataJson as any)?.disable_comment ?? false;
      const disableStitch = (post.metadataJson as any)?.disable_stitch ?? false;
      const videoCoverTimestampMs = (post.metadataJson as any)?.video_cover_timestamp_ms ?? 1000;

      const tkResult = await publishTikTokVideo(
        accessToken,
        post.mediaUrl,
        post.content ? post.content.substring(0, 150) : 'Video Post',
        post.content || '',
        privacyLevel,
        {
          disableDuet,
          disableComment,
          disableStitch,
          videoCoverTimestampMs,
        }
      );

      if (tkResult.success && tkResult.platformPostId) {
        await db
          .update(postTargets)
          .set({
            status: 'success',
            platformPostId: tkResult.platformPostId,
          })
          .where(eq(postTargets.id, target.id));
        return { success: true, platformPostId: tkResult.platformPostId };
      } else {
        await db
          .update(postTargets)
          .set({ status: 'failed' })
          .where(eq(postTargets.id, target.id));
        return { success: false, error: tkResult.error || 'Failed to dispatch TikTok video publish.' };
      }
    }

    return { success: false, error: 'Platform integration not recognized.' };
  } catch (targetErr: any) {
    console.error(`[Publish Target Error] postId=${postId} platform=${activePlatform}:`, targetErr?.cause?.message || targetErr?.message || targetErr);
    await db
      .update(postTargets)
      .set({ status: 'failed' })
      .where(eq(postTargets.id, target.id));
    return { success: false, error: targetErr?.message || 'Unexpected platform publish error.' };
  }
}

/**
 * Consolidates ultimate campaign status from all post_targets rows.
 */
export async function consolidatePostOutcome(postId: string) {
  const allTargetsOfPost = await db
    .select()
    .from(postTargets)
    .where(eq(postTargets.postId, postId));

  const totalTargets = allTargetsOfPost.length;
  const successCount = allTargetsOfPost.filter((t) => t.status === 'success').length;
  const failedCount = allTargetsOfPost.filter((t) => t.status === 'failed').length;

  console.log(`[Campaign Outcome Evaluator] Post ID: ${postId} | Targets: ${totalTargets} | Successes: ${successCount} | Failures: ${failedCount}`);

  if (successCount > 0) {
    await db
      .update(posts)
      .set({ status: 'published', publishedAt: new Date() })
      .where(eq(posts.id, postId));
  } else {
    await db
      .update(posts)
      .set({ status: 'failed' })
      .where(eq(posts.id, postId));
  }

  return { totalTargets, successCount, failedCount };
}

/**
 * Direct in-process publishing executor used when Inngest Cloud/Dev is unconfigured or unreachable
 * (for example, on Hostinger before Inngest Cloud keys are synced).
 */
export async function executePublishPostDirect(postId: string) {
  console.log(`[Direct Publish] Starting in-process publishing for postId: ${postId}`);

  const postRows = await db.select().from(posts).where(eq(posts.id, postId));
  if (postRows.length === 0) {
    console.warn(`[Direct Publish] Post ${postId} does not exist in database.`);
    return { success: false, reason: 'Post not found.' };
  }

  const targetRows = await db
    .select()
    .from(postTargets)
    .where(and(eq(postTargets.postId, postId), eq(postTargets.status, 'pending')));

  if (targetRows.length === 0) {
    console.log(`[Direct Publish] Post ${postId} has no pending targets queued.`);
    return { success: true, reason: 'No pending targets.' };
  }

  const post = postRows[0];
  const results = [];
  for (const target of targetRows) {
    const res = await publishSinglePostTarget(post, target);
    console.log(`[Direct Publish] Target ${target.platform} finished:`, res);
    results.push({ targetId: target.id, platform: target.platform, ...res });
  }

  const outcome = await consolidatePostOutcome(postId);
  return { success: outcome.successCount > 0, outcome, results };
}

export const publishPost = inngest.createFunction(
  {
    id: 'publish-post',
    name: 'Publish Social Media Post',
    retries: 3,
    triggers: [{ event: 'post.publish' }]
  },
  async ({ event, step }) => {
    const { postId } = event.data as { postId: string };

    // Part A: Retrieve the post and its targets
    const postDetails = await step.run('resolve-post-targets', async () => {
      const postRows = await db.select().from(posts).where(eq(posts.id, postId));
      if (postRows.length === 0) {
        return null;
      }

      const targetRows = await db
        .select()
        .from(postTargets)
        .where(and(eq(postTargets.postId, postId), eq(postTargets.status, 'pending')));

      return {
        post: postRows[0],
        targets: targetRows,
      };
    });

    if (!postDetails) {
      console.warn(`[Publish Job] Post ${postId} does not exist in the database.`);
      return { success: false, reason: 'Post not found.' };
    }

    const { post, targets } = postDetails;

    if (targets.length === 0) {
      console.log(`[Publish Job] Post ${postId} has no 'pending' platforms queued.`);
      return { success: true, reason: 'No pending targets.' };
    }

    // Part B: Disseminate across queued targets
    for (let index = 0; index < targets.length; index++) {
      const target = targets[index];
      await step.run(`process-target-stepid-${index}`, async () => {
        return await publishSinglePostTarget(post, target);
      });
    }

    // Part C: Consolidate ultimate campaign success values
    await step.run('evaluate-campaign-outcomes-v2', async () => {
      await consolidatePostOutcome(postId);
    });

    return { success: true };
  }
);

/**
 * Scheduled recurrent cron function to dispatch due post schedules.
 * Triggered by: cron "*\/15 * * * *"
 * Fetches scheduled posts and publishes them automatically.
 */
export const checkScheduledPosts = inngest.createFunction(
  { 
    id: 'check-scheduled-posts', 
    name: 'Check & Dispatch Scheduled Posts',
    triggers: [{ cron: '*/15 * * * *' }]
  },
  async ({ step }) => {
    const duePosts = await step.run('query-due-posts', async () => {
      const now = new Date();
      // Search scheduled items where completion is due
      const rows = await db
        .select()
        .from(posts)
        .where(and(eq(posts.status, 'scheduled'), lte(posts.scheduledAt, now)));

      // Prevent simultaneous double processing by temporarily preparing them
      for (const p of rows) {
        await db.update(posts).set({ status: 'draft' }).where(eq(posts.id, p.id));
      }

      return rows;
    });

    if (duePosts.length === 0) {
      return { processed: 0 };
    }

    // Direct jobs trigger
    for (const p of duePosts) {
      await step.run(`trigger-publish-${p.id}`, async () => {
        // Change status from temp draft back to published/working in progress
        await db.update(posts).set({ status: 'scheduled' }).where(eq(posts.id, p.id));

        // Sync targets of this post back to pending status so the publisher processes them
        await db
          .update(postTargets)
          .set({ status: 'pending' })
          .where(eq(postTargets.postId, p.id));

        await inngest.send({
          name: 'post.publish',
          data: { postId: p.id },
        });
      });
    }

    return { processed: duePosts.length };
  }
);

/**
 * Scheduled recurrent cron function to check for new comments on Facebook, Instagram, and YouTube.
 * Automatically replies to comments matching keyword rules.
 * Triggered by: cron "*\/5 * * * *"
 */
export const checkNewComments = inngest.createFunction(
  {
    id: 'check-new-comments',
    name: 'Check & Auto-Reply Comments',
    triggers: [{ cron: '*/5 * * * *' }]
  },
  async ({ step }) => {
    // 1. Fetch active rules
    const activeRules = await step.run('fetch-active-rules', async () => {
      return await db
        .select()
        .from(autoCommentRules)
        .where(eq(autoCommentRules.isActive, true));
    });

    if (activeRules.length === 0) {
      return { status: 'idle', activeRulesCount: 0 };
    }

    let totalMatchedCount = 0;
    let totalRepliedCount = 0;

    for (const rule of activeRules) {
      await step.run(`process-rule-${rule.id}`, async () => {
        try {
          console.log(`[AutoComment Poller] Evaluating active rule: "${rule.name}" for user: ${rule.userId}`);

          // Fetch user configurations
          const userSettingsList = await db
            .select()
            .from(autoCommentSettings)
            .where(eq(autoCommentSettings.userId, rule.userId));
            
          const settings = userSettingsList[0] || {
            pollingInterval: 5,
            maxRepliesPerHour: 50,
            excludeKeywords: [],
            replyToOwnComments: false,
            enableAiReplies: true,
            aiModel: 'gemini-3.5-flash',
          };

          // Hour limit validation query
          const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
          const recentLogs = await db
            .select()
            .from(autoCommentLogs)
            .where(eq(autoCommentLogs.ruleId, rule.id));

          const recentCount = recentLogs.filter(
            (l) => l.status === 'success' && l.createdAt && l.createdAt.getTime() > oneHourAgo.getTime()
          ).length;

          if (recentCount >= settings.maxRepliesPerHour) {
            console.warn(`[AutoComment Poller] User ${rule.userId} exceeded hourly reply velocity limit of ${settings.maxRepliesPerHour}. Skipping matching rules.`);
            return;
          }

          // Loop platforms and match channels
          for (const platform of rule.platforms) {
            if (platform === 'tiktok') continue; // Not supported / Excluded as specified

            const accounts = await db
              .select()
              .from(socialAccounts)
              .where(
                and(
                  eq(socialAccounts.userId, rule.userId),
                  eq(socialAccounts.platform, platform),
                  eq(socialAccounts.isConnected, true)
                )
              );

            // Filter specific accounts if targeted
            const targetAccounts = rule.accountIds.includes('all')
              ? accounts
              : accounts.filter((acc) => rule.accountIds.includes(acc.id));

            for (const account of targetAccounts) {
              const token = await getOrRefreshAccessToken(rule.userId, platform as any, account.id);
              if (!token) {
                console.warn(`[AutoComment Poller] Could not resolve oauth token for ${platform} channel: ${account.accountName}`);
                continue;
              }

              if (platform === 'facebook') {
                const fetched = await fetchFacebookComments(account.platformAccountId, token);
                for (const comment of fetched) {
                  // Skip self comments
                  const isSelf = comment.from?.id === account.platformAccountId;
                  if (isSelf && !settings.replyToOwnComments) continue;

                  // Unique comment reply verification
                  const registeredLogs = await db
                    .select()
                    .from(autoCommentLogs)
                    .where(eq(autoCommentLogs.platformCommentId, comment.id));

                  if (registeredLogs.length > 0) continue; // Already processed

                  // Exclude keywords detection
                  const lowercaseMsg = comment.message.toLowerCase();
                  const hasExcludeWord = settings.excludeKeywords.some((excWord) =>
                    lowercaseMsg.includes(excWord.toLowerCase())
                  );
                  if (hasExcludeWord) continue;

                  // Rule keyword matching check
                  const matchResult = matchKeywords(comment.message, rule.keywords);
                  if (matchResult.matched) {
                    totalMatchedCount++;

                    // Resolve response text
                    let finalResponse = '';
                    if (settings.enableAiReplies) {
                      finalResponse = await generateAiReply({
                        brandName: account.accountName,
                        platform: 'Facebook',
                        commenterName: comment.from?.name || 'User',
                        commentText: comment.message,
                        replyTemplate: rule.replyTemplate,
                      });
                    } else {
                      finalResponse = rule.replyTemplate
                        .replace(/{commenter}/gi, comment.from?.name || 'User')
                        .replace(/{brand}/gi, account.accountName);
                    }

                    const delayMins = rule.replyDelayMinutes || 5;
                    const scheduledAt = new Date(Date.now() + delayMins * 60 * 1000);

                    // Place in scheduler queue with pending state
                    await db.insert(autoCommentLogs).values({
                      id: 'log_' + crypto.randomBytes(8).toString('hex'),
                      ruleId: rule.id,
                      platform: 'facebook',
                      platformPostId: comment.platformPostId,
                      platformCommentId: comment.id,
                      commenterName: comment.from?.name || 'Anonymous',
                      commentText: comment.message,
                      matchedKeywords: matchResult.matchedKeywords,
                      replyText: finalResponse,
                      status: 'pending',
                      errorMessage: null,
                      platformAccountId: account.platformAccountId,
                      platformAccountName: account.accountName,
                      commenterPlatformId: comment.from?.id || '',
                      commenterUsername: comment.from?.name || '',
                      postPlatformId: comment.platformPostId,
                      retryCount: 0,
                      scheduledAt: scheduledAt,
                      createdAt: new Date(),
                    });

                    totalRepliedCount++;
                  }
                }
              }

              if (platform === 'instagram') {
                const fetched = await fetchInstagramComments(account.platformAccountId, token);
                for (const comment of fetched) {
                  // Skip self comments
                  const isSelf = comment.username === account.accountName;
                  if (isSelf && !settings.replyToOwnComments) continue;

                  // Unique comment reply verification
                  const registeredLogs = await db
                    .select()
                    .from(autoCommentLogs)
                    .where(eq(autoCommentLogs.platformCommentId, comment.id));

                  if (registeredLogs.length > 0) continue;

                  // Exclude keywords detection
                  const lowercaseMsg = comment.message.toLowerCase();
                  const hasExcludeWord = settings.excludeKeywords.some((excWord) =>
                    lowercaseMsg.includes(excWord.toLowerCase())
                  );
                  if (hasExcludeWord) continue;

                  // Rule matching check
                  const matchResult = matchKeywords(comment.message, rule.keywords);
                  if (matchResult.matched) {
                    totalMatchedCount++;

                    let finalResponse = '';
                    if (settings.enableAiReplies) {
                      finalResponse = await generateAiReply({
                        brandName: account.accountName,
                        platform: 'Instagram',
                        commenterName: comment.username,
                        commentText: comment.message,
                        replyTemplate: rule.replyTemplate,
                      });
                    } else {
                      finalResponse = rule.replyTemplate
                        .replace(/{commenter}/gi, comment.username)
                        .replace(/{brand}/gi, account.accountName);
                    }

                    const delayMins = rule.replyDelayMinutes || 5;
                    const scheduledAt = new Date(Date.now() + delayMins * 60 * 1000);

                    await db.insert(autoCommentLogs).values({
                      id: 'log_' + crypto.randomBytes(8).toString('hex'),
                      ruleId: rule.id,
                      platform: 'instagram',
                      platformPostId: comment.platformPostId,
                      platformCommentId: comment.id,
                      commenterName: comment.username,
                      commentText: comment.message,
                      matchedKeywords: matchResult.matchedKeywords,
                      replyText: finalResponse,
                      status: 'pending',
                      errorMessage: null,
                      platformAccountId: account.platformAccountId,
                      platformAccountName: account.accountName,
                      commenterPlatformId: comment.username,
                      commenterUsername: comment.username,
                      postPlatformId: comment.platformPostId,
                      retryCount: 0,
                      scheduledAt: scheduledAt,
                      createdAt: new Date(),
                    });

                    totalRepliedCount++;
                  }
                }
              }

              if (platform === 'youtube') {
                const fetched = await fetchYouTubeComments(account.platformAccountId, token);
                for (const comment of fetched) {
                  // Skip self comments
                  const isSelf = comment.authorName === account.accountName;
                  if (isSelf && !settings.replyToOwnComments) continue;

                  // Unique comment reply verification
                  const registeredLogs = await db
                    .select()
                    .from(autoCommentLogs)
                    .where(eq(autoCommentLogs.platformCommentId, comment.id));

                  if (registeredLogs.length > 0) continue;

                  // Exclude keywords detection
                  const lowercaseMsg = comment.message.toLowerCase();
                  const hasExcludeWord = settings.excludeKeywords.some((excWord) =>
                    lowercaseMsg.includes(excWord.toLowerCase())
                  );
                  if (hasExcludeWord) continue;

                  // Rule matching check
                  const matchResult = matchKeywords(comment.message, rule.keywords);
                  if (matchResult.matched) {
                    totalMatchedCount++;

                    let finalResponse = '';
                    if (settings.enableAiReplies) {
                      finalResponse = await generateAiReply({
                        brandName: account.accountName,
                        platform: 'YouTube',
                        commenterName: comment.authorName,
                        commentText: comment.message,
                        replyTemplate: rule.replyTemplate,
                      });
                    } else {
                      finalResponse = rule.replyTemplate
                        .replace(/{commenter}/gi, comment.authorName)
                        .replace(/{brand}/gi, account.accountName);
                    }

                    const delayMins = rule.replyDelayMinutes || 5;
                    const scheduledAt = new Date(Date.now() + delayMins * 60 * 1000);

                    await db.insert(autoCommentLogs).values({
                      id: 'log_' + crypto.randomBytes(8).toString('hex'),
                      ruleId: rule.id,
                      platform: 'youtube',
                      platformPostId: comment.platformPostId,
                      platformCommentId: comment.id,
                      commenterName: comment.authorName,
                      commentText: comment.message,
                      matchedKeywords: matchResult.matchedKeywords,
                      replyText: finalResponse,
                      status: 'pending',
                      errorMessage: null,
                      platformAccountId: account.platformAccountId,
                      platformAccountName: account.accountName,
                      commenterPlatformId: comment.authorName,
                      commenterUsername: comment.authorName,
                      postPlatformId: comment.platformPostId,
                      retryCount: 0,
                      scheduledAt: scheduledAt,
                      createdAt: new Date(),
                    });

                    totalRepliedCount++;
                  }
                }
              }
            }
          }
        } catch (ruleErr: any) {
          console.error(`[AutoComment Poller Error] Failed to process rule ${rule.id}:`, ruleErr);
        }
      });
    }

    return {
      status: 'success',
      activeRulesCount: activeRules.length,
      totalMatchedCount,
      totalRepliedCount,
    };
  }
);

/**
 * Scheduled recurrent cron function to pick up scheduled comment replies,
 * post them via the platform APIs, handle token refreshed updates, and record transaction outcomes.
 * Triggered by: cron "* * * * *"
 */
export const postScheduledReplies = inngest.createFunction(
  {
    id: 'post-scheduled-replies',
    name: 'Post Scheduled Comment Replies',
    triggers: [{ cron: '* * * * *' }]
  },
  async ({ step }) => {
    const now = new Date();
    
    // 1. Fetch pending logs where scheduledAt <= now
    const pendingLogs = await step.run('fetch-pending-logs', async () => {
      return await db
        .select()
        .from(autoCommentLogs)
        .where(
          and(
            eq(autoCommentLogs.status, 'pending'),
            lte(autoCommentLogs.scheduledAt, now)
          )
        );
    });

    if (pendingLogs.length === 0) {
      return { status: 'idle', logsProcessed: 0 };
    }

    let successCount = 0;
    let failedCount = 0;

    for (const log of pendingLogs) {
      await step.run(`post-reply-${log.id}`, async () => {
        try {
          console.log(`[Inngest postScheduledReplies] Processing reply log ID ${log.id}`);

          // Set status to 'processing' to safeguard against concurrent/duplicate postings
          await db
            .update(autoCommentLogs)
            .set({ status: 'processing' })
            .where(eq(autoCommentLogs.id, log.id));

          // Fetch rule to know userId
          const ruleList = await db
            .select()
            .from(autoCommentRules)
            .where(eq(autoCommentRules.id, log.ruleId));
          const rule = ruleList[0];
          
          if (!rule) {
            await db
              .update(autoCommentLogs)
              .set({
                status: 'failed',
                errorMessage: 'Underlying Auto-Reply rule definition was deleted.'
              })
              .where(eq(autoCommentLogs.id, log.id));
            failedCount++;
            return;
          }

          // Fetch the social account
          const accountsList = await db
            .select()
            .from(socialAccounts)
            .where(
              and(
                eq(socialAccounts.userId, rule.userId),
                eq(socialAccounts.platform, log.platform),
                eq(socialAccounts.platformAccountId, log.platformAccountId || '')
              )
            );
          const account = accountsList[0];

          if (!account) {
            await db
              .update(autoCommentLogs)
              .set({
                status: 'failed',
                errorMessage: 'Social account credentials not found in database.'
              })
              .where(eq(autoCommentLogs.id, log.id));
            failedCount++;
            return;
          }

          // Get or refresh access token
          const token = await getOrRefreshAccessToken(rule.userId, log.platform as any, account.id);
          if (!token) {
            const nextRetry = log.retryCount + 1;
            const maxR = rule.maxRetries || 3;
            if (nextRetry >= maxR) {
              await db
                .update(autoCommentLogs)
                .set({
                  status: 'failed',
                  retryCount: nextRetry,
                  errorMessage: 'Failed to refresh OAuth credentials.'
                })
                .where(eq(autoCommentLogs.id, log.id));
              failedCount++;
            } else {
              await db
                .update(autoCommentLogs)
                .set({
                  status: 'pending',
                  retryCount: nextRetry,
                  scheduledAt: new Date(Date.now() + 5 * 60 * 1000), // delay retry 5 mins
                  errorMessage: 'Temporary token refresh failure (will retry).'
                })
                .where(eq(autoCommentLogs.id, log.id));
            }
            return;
          }

          // Execute actual post reply to the live target platform
          let publishRes: { success: boolean; id?: string; error?: string } = { success: false };
          if (log.platform === 'facebook') {
            publishRes = await replyToFacebookComment(log.platformCommentId, log.replyText, token);
          } else if (log.platform === 'instagram') {
            publishRes = await replyToInstagramComment(log.platformCommentId, log.replyText, token);
          } else if (log.platform === 'youtube') {
            publishRes = await replyToYouTubeComment(log.platformCommentId, log.replyText, token);
          }

          if (publishRes.success) {
            let replyUrl = null;
            if (log.platform === 'facebook') {
              replyUrl = `https://facebook.com/${log.platformCommentId}`;
            } else if (log.platform === 'instagram') {
              replyUrl = `https://instagram.com/p/${log.platformPostId}`;
            } else if (log.platform === 'youtube') {
              replyUrl = `https://youtube.com/watch?v=${log.postPlatformId}`;
            }

            await db
              .update(autoCommentLogs)
              .set({
                status: 'success',
                replyPlatformId: publishRes.id || null,
                replyUrl: replyUrl,
                repliedAt: new Date(),
                errorMessage: null
              })
              .where(eq(autoCommentLogs.id, log.id));
            successCount++;
          } else {
            const nextRetry = log.retryCount + 1;
            const maxR = rule.maxRetries || 3;
            if (nextRetry >= maxR) {
              await db
                .update(autoCommentLogs)
                .set({
                  status: 'failed',
                  retryCount: nextRetry,
                  errorMessage: publishRes.error || 'Failed to post reply after maximum retries.'
                })
                .where(eq(autoCommentLogs.id, log.id));
              failedCount++;
            } else {
              // Delay next retry by 10 minutes
              await db
                .update(autoCommentLogs)
                .set({
                  status: 'pending',
                  retryCount: nextRetry,
                  scheduledAt: new Date(Date.now() + 10 * 60 * 1000),
                  errorMessage: publishRes.error || 'API Rejected reply: scheduled retry.'
                })
                .where(eq(autoCommentLogs.id, log.id));
            }
          }
        } catch (err: any) {
          console.error(`[Inngest postScheduledReplies] Error on log ID ${log.id}:`, err);
          const nextRetry = log.retryCount + 1;
          await db
            .update(autoCommentLogs)
            .set({
              status: 'failed',
              retryCount: nextRetry,
              errorMessage: err.message || 'Unexpected exception inside postScheduledReplies function.'
            })
            .where(eq(autoCommentLogs.id, log.id));
          failedCount++;
        }
      });
    }

    return {
      status: 'success',
      logsProcessed: pendingLogs.length,
      successCount,
      failedCount
    };
  }
);

/**
 * Har 5 minute baad chalne wala cron job jo connected social accounts se naye comments fetch karta hai.
 * incremental checks ke liye lastCheckedAt use karta hai taake bar bar purane comments na fetch hon.
 */
export const commentMonitor = inngest.createFunction(
  {
    id: 'comment-monitor',
    name: 'Monitor Social Media Comments',
    triggers: [{ cron: '*/5 * * * *' }]
  },
  async ({ step }) => {
    // 1. Sabhi active rules ko database se fetch karein
    const activeRules = await step.run('fetch-active-rules', async () => {
      return await db
        .select()
        .from(autoReplyRules)
        .where(eq(autoReplyRules.isActive, true));
    });

    if (activeRules.length === 0) {
      console.log('[comment-monitor] Koi active rules nahi mile database mein.');
      return { status: 'idle', activeRulesCount: 0 };
    }

    let insertedCount = 0;

    for (const rule of activeRules) {
      await step.run(`process-rule-${rule.id}`, async () => {
        try {
          const accountId = rule.accountId;
          if (!accountId) {
            console.warn(`[comment-monitor] Rule ${rule.id} ke pass accountId set nahi hai.`);
            return;
          }

          // Rule ke owner aur account status ko verify karein
          const accounts = await db
            .select()
            .from(socialAccounts)
            .where(
              and(
                eq(socialAccounts.id, accountId),
                eq(socialAccounts.userId, rule.userId),
                eq(socialAccounts.isConnected, true)
              )
            );

          const account = accounts[0];
          if (!account) {
            console.warn(`[comment-monitor] Active social account nahi mila rule ID ${rule.id} ke liye.`);
            return;
          }

          // OAuth credential nikalen ya automatically refresh karein
          const token = await getOrRefreshAccessToken(rule.userId, rule.platform as any, account.id);
          if (!token) {
            console.error(`[comment-monitor] Account ID ${account.id} ke liye token refresh nakam raha.`);
            return;
          }

          // incremental fetching ke liye timestamp calculate karein
          // Agar rule pehle kabhi check nahi hua tou pichle 30 minute ke comments nikaalenge
          const sinceDate = rule.lastCheckedAt 
            ? new Date(rule.lastCheckedAt) 
            : new Date(Date.now() - 30 * 60 * 1000);

          let fetchedComments: Array<{
            id: string;
            message: string;
            commenterName: string;
            postId: string;
          }> = [];

          // Platform-specific API calls incremental filtering ke sath
          if (rule.platform === 'facebook') {
            const fbComments = await fetchFacebookComments(account.platformAccountId, token, sinceDate);
            fetchedComments = fbComments.map(c => ({
              id: c.id,
              message: c.message,
              commenterName: c.from?.name || 'Anonymous FB User',
              postId: c.platformPostId,
            }));
          } else if (rule.platform === 'instagram') {
            const igComments = await fetchInstagramComments(account.platformAccountId, token, sinceDate);
            fetchedComments = igComments.map(c => ({
              id: c.id,
              message: c.message,
              commenterName: c.username,
              postId: c.platformPostId,
            }));
          } else if (rule.platform === 'youtube') {
            const ytComments = await fetchYouTubeComments(account.platformAccountId, token, sinceDate);
            fetchedComments = ytComments.map(c => ({
              id: c.id,
              message: c.message,
              commenterName: c.authorName,
              postId: c.platformPostId,
            }));
          }

          console.log(`[comment-monitor] Rule ${rule.id} (${rule.platform}) ke liye total comments mile: ${fetchedComments.length}`);

          // Har comment ke liye verify karein aur match hone par log pending queue mein dalein
          for (const comment of fetchedComments) {
            // Check karein ke kahin yeh comment pehle hi logged toh nahi hai
            const existing = await db
              .select()
              .from(commentLogs)
              .where(eq(commentLogs.platformCommentId, comment.id));

            if (existing.length > 0) {
              // duplicate comment skip karein
              continue;
            }

            let matched = false;
            let matchedKeyword: string | null = null;

            if (rule.triggerType === 'any_comment') {
              matched = true;
            } else if (rule.triggerType === 'keyword_match' || rule.triggerType === 'keyword') {
              const keywords = rule.keywords || [];
              const textToMatch = comment.message.toLowerCase();
              for (const kw of keywords) {
                if (textToMatch.includes(kw.toLowerCase())) {
                  matched = true;
                  matchedKeyword = kw;
                  break;
                }
              }
            }

            // Agar trigger criteria match ho jaye toh entry database mein insert karein
            if (matched) {
              const uniqueLogId = 'clog_' + crypto.randomBytes(8).toString('hex');
              
              await db.insert(commentLogs).values({
                id: uniqueLogId,
                ruleId: rule.id,
                platform: rule.platform,
                accountId: account.id,
                postId: comment.postId,
                platformCommentId: comment.id,
                commenterName: comment.commenterName,
                commentText: comment.message,
                matchedKeyword: matchedKeyword || 'any_comment',
                status: 'pending',
                scheduledAt: new Date(),
                createdAt: new Date(),
              });
              
              insertedCount++;
              console.log(`[comment-monitor] Naya matching comment log queue mein add kiya gaya: ID ${uniqueLogId}, Comment: "${comment.message}"`);
            }
          }

          // Rule ki lastCheckedAt ko update karein taake agari dafa naye comments hi aayen
          await db
            .update(autoReplyRules)
            .set({ lastCheckedAt: new Date() })
            .where(eq(autoReplyRules.id, rule.id));

        } catch (ruleErr: any) {
          console.error(`[comment-monitor] Rule ID ${rule.id} processing ke doran error:`, ruleErr);
        }
      });
    }

    return {
      status: 'success',
      activeRulesCount: activeRules.length,
      insertedLogsCount: insertedCount,
    };
  }
);

/**
 * Queue mein pare hue 'pending' comment logs ko 1-minute cron par process aur reply karta hai.
 * Gemini AI ya static templates ke use se reply text tayar karta hai aur sahi platform par send karta hai.
 */
export const processReplies = inngest.createFunction(
  {
    id: 'process-replies',
    name: 'Process Scheduled Auto-Replies',
    triggers: [{ cron: '* * * * *' }]
  },
  async ({ step }) => {
    // 1. Pending comments database se fetch karein
    const pendingLogs = await step.run('fetch-pending', async () => {
      return await db
        .select()
        .from(commentLogs)
        .where(eq(commentLogs.status, 'pending'));
    });

    if (pendingLogs.length === 0) {
      return { status: 'idle', logsProcessed: 0 };
    }

    console.log(`[process-replies] Queue mein ${pendingLogs.length} pending replies mile hain jinhein process karna hai.`);

    let successCount = 0;
    let failedCount = 0;

    for (const log of pendingLogs) {
      await step.run(`process-reply-log-${log.id}`, async () => {
        try {
          // Status pehle hi 'processing' set karein taake double trigger na ho
          await db
            .update(commentLogs)
            .set({ status: 'processing' })
            .where(eq(commentLogs.id, log.id));

          // Is comment log se mutalqa rule nikalen
          const ruleList = await db
            .select()
            .from(autoReplyRules)
            .where(eq(autoReplyRules.id, log.ruleId));
          const rule = ruleList[0];

          if (!rule) {
            await db
              .update(commentLogs)
              .set({
                status: 'failed',
                errorMessage: 'Mutalqa Auto Reply Rule database se nahi mila.'
              })
              .where(eq(commentLogs.id, log.id));
            failedCount++;
            return;
          }

          // Target social media credentials nikalem
          const accountList = await db
            .select()
            .from(socialAccounts)
            .where(
              and(
                eq(socialAccounts.id, log.accountId || ''),
                eq(socialAccounts.isConnected, true)
              )
            );
          const account = accountList[0];

          if (!account) {
            await db
              .update(commentLogs)
              .set({
                status: 'failed',
                errorMessage: 'Social Account credentials ya to isConnected false hai ya mila nahi.'
              })
              .where(eq(commentLogs.id, log.id));
            failedCount++;
            return;
          }

          // Access token refresh karo agar purana ya expired ho
          const token = await getOrRefreshAccessToken(rule.userId, account.platform as any, account.id);
          if (!token) {
            await db
              .update(commentLogs)
              .set({
                status: 'failed',
                errorMessage: 'API token refresh karne mein nakami hui.'
              })
              .where(eq(commentLogs.id, log.id));
            failedCount++;
            return;
          }

          // Reply tayar karein (Gemini AI se ya phir manual custom template se)
          let textReply = '';
          if (rule.useGemini) {
            textReply = await generateAiReply({
              brandName: account.accountName,
              platform: rule.platform,
              commenterName: log.commenterName,
              commentText: log.commentText,
              replyTemplate: rule.geminiContext || 'Write a friendly, polite reply.',
            });
          } else {
            textReply = rule.replyMessage || 'Thank you for your response!';
            textReply = textReply
              .replace(/{commenter}/gi, log.commenterName)
              .replace(/{brand}/gi, account.accountName);
          }

          let postResult: { success: boolean; id?: string; error?: string } = { success: false };

          // Real platform Graph APIs par POST dispatch karein
          if (rule.platform === 'facebook') {
            postResult = await replyToFacebookComment(log.platformCommentId, textReply, token);
          } else if (rule.platform === 'instagram') {
            postResult = await replyToInstagramComment(log.platformCommentId, textReply, token);
          } else if (rule.platform === 'youtube') {
            postResult = await replyToYouTubeComment(log.platformCommentId, textReply, token);
          }

          // Database ko transaction key status updates ke sath update karein
          if (postResult.success) {
            await db
              .update(commentLogs)
              .set({
                status: 'success',
                replyText: textReply,
                repliedAt: new Date()
              })
              .where(eq(commentLogs.id, log.id));
            
            successCount++;
            console.log(`[process-replies] Comment Log ${log.id} successfully reply ho chuka hai! Platform reply ID: ${postResult.id}`);
          } else {
            const isRateLimit = postResult.error?.includes('429') || postResult.error?.includes('rate limit');
            await db
              .update(commentLogs)
              .set({
                status: 'failed',
                errorMessage: isRateLimit ? `Rate limit dynamic block: ${postResult.error}` : (postResult.error || 'Platform API ne reply reject kiya.'),
              })
              .where(eq(commentLogs.id, log.id));
            
            failedCount++;
            console.error(`[process-replies] Comment Log ${log.id} reply failed ho gaya. Error:`, postResult.error);
          }
        } catch (postErr: any) {
          console.error(`[process-replies EXCEPTION] Error processing log ${log.id}:`, postErr);
          await db
            .update(commentLogs)
            .set({
              status: 'failed',
              errorMessage: postErr.message || 'Unexpected exception occurred while posting. Check code.'
            })
            .where(eq(commentLogs.id, log.id));
          failedCount++;
        }
      });
    }

    return {
      status: 'success',
      totalProcessed: pendingLogs.length,
      successCount,
      failedCount
    };
  }
);

/**
 * Inngest event subscriber to schedule a future social campaign post.
 * Triggered by: "post.scheduled"
 * Sleep until the targeted publishing time, then send the "post.publish" event to initiate execution.
 * Configured with cancelOn to automatically support rescheduling and cancelation.
 */
export const schedulePublishPost = inngest.createFunction(
  {
    id: 'schedule-publish-post',
    name: 'Schedule Social Media Post',
    triggers: [{ event: 'post.scheduled' }],
    cancelOn: [
      {
        event: 'post.scheduled.cancel',
        match: 'data.postId',
      }
    ]
  },
  async ({ event, step }) => {
    const { postId, scheduledAt } = event.data as { postId: string; scheduledAt: string };
    
    // Wait until scheduled hour/minute/second
    await step.sleepUntil('wait-for-publish-time', new Date(scheduledAt));
    
    // Send post.publish to publish the post!
    await step.run('trigger-publishing-execution', async () => {
      // Set status to scheduled in DB if it was changed or just to ensure it's correct
      const [p] = await db.select().from(posts).where(eq(posts.id, postId));
      if (p && p.status === 'scheduled') {
        await inngest.send({
          name: 'post.publish',
          data: { postId },
        });
      }
    });

    return { success: true };
  }
);


