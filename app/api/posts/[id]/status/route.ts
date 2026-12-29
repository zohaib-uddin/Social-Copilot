import { NextResponse } from 'next/server';
import { db } from '../../../../../lib/db';
import { posts, postTargets } from '../../../../../lib/db/schema';
import { eq, and } from 'drizzle-orm';
import { inngest } from '../../../../../lib/inngest/client';

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;

    // 1. Verify post exists
    const postRows = await db.select().from(posts).where(eq(posts.id, id));
    if (postRows.length === 0) {
      return NextResponse.json({ success: false, error: 'Post not found.' }, { status: 404 });
    }

    // 2. Restore failed platform targets back to pending status
    await db
      .update(postTargets)
      .set({ status: 'pending' })
      .where(and(eq(postTargets.postId, id), eq(postTargets.status, 'failed')));

    // 3. Mark main post as scheduled
    await db
      .update(posts)
      .set({ status: 'scheduled' })
      .where(eq(posts.id, id));

    // 4. Dispatch the Inngest event immediately
    await inngest.send({
      name: 'post.publish',
      data: { postId: id },
    });

    return NextResponse.json({
      success: true,
      message: 'Re-publishing and synchronization triggered via Inngest.',
    });
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Unknown retry exception';
    return NextResponse.json({ success: false, error: errMsg }, { status: 500 });
  }
}
