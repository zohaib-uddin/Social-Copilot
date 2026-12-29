/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type PageView = 'landing' | 'signin' | 'signup' | 'dashboard';

export type DashboardTab = 'overview' | 'calendar' | 'autoreply' | 'accounts' | 'billing' | 'settings' | 'compose' | 'posts';

export interface SocialAccount {
  id: string;
  platform: 'twitter' | 'linkedin' | 'instagram' | 'facebook' | 'tiktok';
  username: string;
  avatarUrl: string;
  followers: number;
  isConnected: boolean;
}

export interface Post {
  id: string;
  content: string;
  platforms: ('twitter' | 'linkedin' | 'instagram' | 'facebook' | 'tiktok' | 'youtube')[];
  status: 'published' | 'scheduled' | 'draft' | 'failed' | 'partially_published';
  scheduledTime?: string;
  mediaUrl?: string;
  postType?: string;
  videoDuration?: number | null;
  metadataJson?: any;
  engagement?: {
    likes: number;
    shares: number;
    comments: number;
    clicks: number;
    impressions: number;
  };
}

export interface AutoReplyRule {
  id: string;
  keyword: string;
  response: string;
  isActive: boolean;
  platform: string;
}

export interface CommentItem {
  id: string;
  authorName: string;
  authorAvatar: string;
  platform: SocialAccount['platform'];
  postContent: string;
  commentContent: string;
  timestamp: string;
  status: 'pending' | 'replied' | 'ignored';
  suggestedReply?: string;
  actualReply?: string;
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  type: 'info' | 'success' | 'warning' | 'alert';
  read: boolean;
}
