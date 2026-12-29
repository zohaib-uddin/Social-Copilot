import { pgTable, text, varchar, boolean, timestamp, index, jsonb, integer } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';

// A. Users Table (Synced with Clerk)
export const users = pgTable('users', {
  id: varchar('id', { length: 255 }).primaryKey(), // Clerk user ID
  email: varchar('email', { length: 255 }).notNull(),
  name: varchar('name', { length: 255 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// B. Social Accounts Table (Stores connected platform handles and handles API credential persistence)
export const socialAccounts = pgTable('social_accounts', {
  id: varchar('id', { length: 255 }).primaryKey(),
  userId: varchar('user_id', { length: 255 })
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  platform: varchar('platform', { length: 50 }).notNull(), // e.g. 'twitter', 'linkedin', 'youtube', 'facebook', 'instagram'
  platformAccountId: varchar('platform_account_id', { length: 255 }).notNull(),
  accountName: varchar('account_name', { length: 255 }).notNull(),
  avatarUrl: text('avatar_url'),
  accessToken: text('access_token').notNull(),
  refreshToken: text('refresh_token'),
  expiresAt: timestamp('expires_at'),
  isConnected: boolean('is_connected').default(true).notNull(),
  scopes: text('scopes').array(),
  customUrl: varchar('custom_url', { length: 255 }),
  description: text('description'),
  subscriberCount: varchar('subscriber_count', { length: 100 }),
  videoCount: varchar('video_count', { length: 100 }),
  viewCount: varchar('view_count', { length: 100 }),
  country: varchar('country', { length: 100 }),
  channelPublishedAt: timestamp('channel_published_at'),
  bannerUrl: text('banner_url'),
  accountType: varchar('account_type', { length: 50 }),
  pageId: varchar('page_id', { length: 255 }),
  igUserId: varchar('ig_user_id', { length: 255 }),
  followersCount: integer('followers_count'),
  displayName: varchar('display_name', { length: 255 }),
  bio: text('bio'),
  isVerified: boolean('is_verified').default(false),
  followingCount: integer('following_count'),
  likesCount: integer('likes_count'),
  deepLink: text('deep_link'),
  profileDeepLink: text('profile_deep_link'),
}, (table) => ({
  userPlatformIdx: index('user_platform_idx').on(table.userId, table.platform),
}));

// C. Posts Table (Chronicles custom social messages and schedules)
export const posts = pgTable('posts', {
  id: varchar('id', { length: 255 }).primaryKey(),
  userId: varchar('user_id', { length: 255 })
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  content: text('content').notNull(),
  status: varchar('status', { length: 50 }).default('draft').notNull(), // 'draft', 'scheduled', 'published', 'failed'
  scheduledAt: timestamp('scheduled_at'),
  publishedAt: timestamp('published_at'),
  mediaUrl: text('media_url'),
  mediaType: varchar('media_type', { length: 100 }),
  postType: varchar('post_type', { length: 100 }).default('text_post').notNull(), // 'community_post' | 'short' | 'video' | 'text_post' | 'reel' | 'story'
  videoDuration: integer('video_duration'),
  metadataJson: jsonb('metadata_json'),
}, (table) => ({
  userIdIdx: index('posts_user_id_idx').on(table.userId),
  statusIdx: index('posts_status_idx').on(table.status),
  scheduledAtIdx: index('posts_scheduled_at_idx').on(table.scheduledAt),
}));

// D. Post Targets Table (Identifies specifically queued social platforms and target outcome IDs)
export const postTargets = pgTable('post_targets', {
  id: varchar('id', { length: 255 }).primaryKey(),
  postId: varchar('post_id', { length: 255 })
    .notNull()
    .references(() => posts.id, { onDelete: 'cascade' }),
  platform: varchar('platform', { length: 255 }).notNull(),
  platformPostId: varchar('platform_post_id', { length: 255 }),
  status: varchar('status', { length: 50 }).default('pending').notNull(), // 'pending', 'success', 'failed'
});

// E. Auto-Reply Rules Table (Custom triggers aur static/AI reply settings store karne ke liye)
export const autoReplyRules = pgTable('auto_reply_rules', {
  id: varchar('id', { length: 255 }).primaryKey(),
  userId: varchar('user_id', { length: 255 })
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  platform: varchar('platform', { length: 50 }).notNull(), // 'youtube' | 'facebook' | 'instagram'
  accountId: varchar('account_id', { length: 255 }), // Connected social account Ref id
  triggerType: varchar('trigger_type', { length: 50 }).notNull(), // 'keyword_match', 'any_comment'
  keywords: text('keywords').array(), // Matching keywords ka array
  replyMessage: text('reply_message'),
  useGemini: boolean('use_gemini').default(false).notNull(),
  geminiContext: text('gemini_context'),
  isActive: boolean('is_active').default(true).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  lastCheckedAt: timestamp('last_checked_at'), // Last time jab comments check kiye gaye thay

  // Backward compatibility ke liye purane fields:
  staticReply: text('static_reply'),
  useAI: boolean('use_ai').default(false).notNull(),
});

// J. Comment Logs Table (Auto-replies ke events track karne ke liye)
export const commentLogs = pgTable('comment_logs', {
  id: varchar('id', { length: 255 }).primaryKey(),
  ruleId: varchar('rule_id', { length: 255 })
    .notNull()
    .references(() => autoReplyRules.id, { onDelete: 'cascade' }),
  platform: varchar('platform', { length: 50 }).notNull(),
  accountId: varchar('account_id', { length: 255 }),
  postId: varchar('post_id', { length: 255 }),
  platformCommentId: varchar('platform_comment_id', { length: 255 }).notNull(),
  commenterName: varchar('commenter_name', { length: 255 }).notNull(),
  commentText: text('comment_text').notNull(),
  matchedKeyword: varchar('matched_keyword', { length: 255 }),
  replyText: text('reply_text'),
  status: varchar('status', { length: 50 }).default('pending').notNull(), // pending, processing, success, failed
  errorMessage: text('error_message'),
  scheduledAt: timestamp('scheduled_at'), // Jab inngest job schedule karega
  repliedAt: timestamp('replied_at'), // Jab actually platform par reply post ho jaye
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// F. Media Assets Table (Holds media library uploads managed on behalf of users)
export const mediaAssets = pgTable('media_assets', {
  id: varchar('id', { length: 255 }).primaryKey(),
  userId: varchar('user_id', { length: 255 })
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  url: text('url').notNull(),
  publicId: varchar('public_id', { length: 255 }).notNull(),
  type: varchar('type', { length: 50 }).notNull(), // 'image', 'video'
  transforms: jsonb('transforms'),
});

// G. Auto Comment Rules Table (Keyword monitoring and templates)
export const autoCommentRules = pgTable('auto_comment_rules', {
  id: varchar('id', { length: 255 }).primaryKey(),
  userId: varchar('user_id', { length: 255 })
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  name: varchar('name', { length: 255 }).notNull(),
  keywords: text('keywords').array().notNull(),
  replyTemplate: text('reply_template').notNull(),
  platforms: text('platforms').array().notNull(), // e.g., ["facebook", "instagram", "youtube"]
  accountIds: text('account_ids').array().notNull(), // Specific social account IDs, or ["all"]
  isActive: boolean('is_active').default(true).notNull(),
  replyDelayMinutes: integer('reply_delay_minutes').default(5).notNull(), // configurable delay in minutes
  maxRetries: integer('max_retries').default(3).notNull(), // max retries if reply service fails
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// H. Auto Comment Logs Table (Tracks automatically generated active comment replies)
export const autoCommentLogs = pgTable('auto_comment_logs', {
  id: varchar('id', { length: 255 }).primaryKey(),
  ruleId: varchar('rule_id', { length: 255 })
    .notNull()
    .references(() => autoCommentRules.id, { onDelete: 'cascade' }),
  platform: varchar('platform', { length: 50 }).notNull(), // 'facebook' | 'instagram' | 'youtube'
  platformPostId: varchar('platform_post_id', { length: 255 }).notNull(),
  platformCommentId: varchar('platform_comment_id', { length: 255 }).notNull(),
  commenterName: varchar('commenter_name', { length: 255 }).notNull(),
  commentText: text('comment_text').notNull(),
  matchedKeywords: text('matched_keywords').array().notNull(),
  replyText: text('reply_text').notNull(),
  status: varchar('status', { length: 50 }).default('pending').notNull(), // 'success' | 'failed' | 'pending' | 'processing' | 'skipped'
  errorMessage: text('error_message'),
  
  // Real API Identity and tracking enhancements
  platformAccountId: varchar('platform_account_id', { length: 255 }), // which account posted the content
  platformAccountName: varchar('platform_account_name', { length: 255 }), // display name of account
  commenterPlatformId: varchar('commenter_platform_id', { length: 255 }), // actual user ID from platform
  commenterUsername: varchar('commenter_username', { length: 255 }), // actual username from platform
  postPlatformId: varchar('post_platform_id', { length: 255 }), // actual post/video ID from platform
  replyPlatformId: varchar('reply_platform_id', { length: 255 }), // actual reply ID from platform, null until posted
  replyUrl: text('reply_url'), // direct link to reply if available
  scheduledAt: timestamp('scheduled_at'), // when reply is scheduled to post
  repliedAt: timestamp('replied_at'), // when reply was actually posted
  retryCount: integer('retry_count').default(0).notNull(), // how many times we tried
  errorDetails: jsonb('error_details'), // details of error if any occurred in JSON structure
  
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// I. Auto Comment Settings Table (Per-user general configurations)
export const autoCommentSettings = pgTable('auto_comment_settings', {
  id: varchar('id', { length: 255 }).primaryKey(),
  userId: varchar('user_id', { length: 255 })
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  pollingInterval: integer('polling_interval').default(5).notNull(), // minutes
  maxRepliesPerHour: integer('max_replies_per_hour').default(50).notNull(),
  excludeKeywords: text('exclude_keywords').array().notNull(),
  replyToOwnComments: boolean('reply_to_own_comments').default(false).notNull(),
  enableAiReplies: boolean('enable_ai_replies').default(true).notNull(),
  aiModel: varchar('ai_model', { length: 50 }).default('gemini-3.5-flash').notNull(),
});

// --- Relations Definitions ---

export const usersRelations = relations(users, ({ many }) => ({
  socialAccounts: many(socialAccounts),
  posts: many(posts),
  autoReplyRules: many(autoReplyRules),
  mediaAssets: many(mediaAssets),
  autoCommentRules: many(autoCommentRules),
  autoCommentSettings: many(autoCommentSettings),
}));

export const socialAccountsRelations = relations(socialAccounts, ({ one }) => ({
  user: one(users, {
    fields: [socialAccounts.userId],
    references: [users.id],
  }),
}));

export const postsRelations = relations(posts, ({ one, many }) => ({
  user: one(users, {
    fields: [posts.userId],
    references: [users.id],
  }),
  targets: many(postTargets),
}));

export const postTargetsRelations = relations(postTargets, ({ one }) => ({
  post: one(posts, {
    fields: [postTargets.postId],
    references: [posts.id],
  }),
}));

export const autoReplyRulesRelations = relations(autoReplyRules, ({ one }) => ({
  user: one(users, {
    fields: [autoReplyRules.userId],
    references: [users.id],
  }),
}));

export const mediaAssetsRelations = relations(mediaAssets, ({ one }) => ({
  user: one(users, {
    fields: [mediaAssets.userId],
    references: [users.id],
  }),
}));

export const autoCommentRulesRelations = relations(autoCommentRules, ({ one, many }) => ({
  user: one(users, {
    fields: [autoCommentRules.userId],
    references: [users.id],
  }),
  logs: many(autoCommentLogs),
}));

export const autoCommentLogsRelations = relations(autoCommentLogs, ({ one }) => ({
  rule: one(autoCommentRules, {
    fields: [autoCommentLogs.ruleId],
    references: [autoCommentRules.id],
  }),
}));

export const autoCommentSettingsRelations = relations(autoCommentSettings, ({ one }) => ({
  user: one(users, {
    fields: [autoCommentSettings.userId],
    references: [users.id],
  }),
}));

export const commentLogsRelations = relations(commentLogs, ({ one }) => ({
  rule: one(autoReplyRules, {
    fields: [commentLogs.ruleId],
    references: [autoReplyRules.id],
  }),
}));
