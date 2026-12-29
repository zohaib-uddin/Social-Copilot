import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { z } from 'zod';
import crypto from 'crypto';
import { eq } from 'drizzle-orm';
import { db } from '../../../lib/db';
import { posts, postTargets } from '../../../lib/db/schema';
import { inngest } from '../../../lib/inngest/client';

const CreatePostSchema = z.object({
  content: z.string().min(1, 'Content copy resides blank.'),
  status: z.enum(['draft', 'scheduled', 'published', 'failed']).default('draft'),
  scheduledTime: z.string().optional().nullable(),
  platforms: z.array(z.string()).default([]),
  mediaUrl: z.string().optional().nullable(),
  postType: z.string().optional().default('text_post'),
  videoDuration: z.number().optional().nullable(),
  metadataJson: z.any().optional(),
});

export async function POST(req: Request) {
  try {
    const session = await auth();
    const userId = session?.userId || 'user_dev';

    const json = await req.json();
    const validated = CreatePostSchema.parse(json);

    const newPostId = 'post_' + crypto.randomBytes(8).toString('hex');
    const scheduledAt = validated.scheduledTime ? new Date(validated.scheduledTime) : null;

    // 1. Persist the main post record
    await db.insert(posts).values({
      id: newPostId,
      userId,
      content: validated.content,
      status: validated.status,
      scheduledAt,
      publishedAt: validated.status === 'published' ? new Date() : null,
      mediaUrl: validated.mediaUrl,
      postType: validated.postType,
      videoDuration: validated.videoDuration,
      metadataJson: validated.metadataJson,
    });

    const targetsCreated = [];

    // 2. Persist individual platform post_targets
    if (validated.platforms.length > 0) {
      for (const platform of validated.platforms) {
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

    // 3. Trigger immediate Inngest job if scheduled within next 5 minutes or published immediately
    const shouldPublishNow =
      validated.status === 'published' ||
      (validated.status === 'scheduled' &&
        scheduledAt &&
        scheduledAt.getTime() <= Date.now() + 5 * 60 * 1000);

    if (shouldPublishNow) {
      // Temporarily mark status to processing/scheduled to avoid cron collision
      if (validated.status === 'published') {
        await db.update(posts).set({ status: 'scheduled' }).where(eq(posts.id, newPostId));
      }

      await inngest.send({
        name: 'post.publish',
        data: { postId: newPostId },
      });
    }

    return NextResponse.json({
      success: true,
      post: {
        id: newPostId,
        userId,
        content: validated.content,
        status: validated.status,
        scheduledTime: validated.scheduledTime,
        mediaUrl: validated.mediaUrl,
        postType: validated.postType,
        videoDuration: validated.videoDuration,
      },
      targets: targetsCreated,
    });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return NextResponse.json({ success: false, error: err.issues[0]?.message || err.message }, { status: 400 });
    }
    const errMsg = err instanceof Error ? err.message : 'Unknown post creation exception';
    return NextResponse.json({ success: false, error: errMsg }, { status: 500 });
  }
}
