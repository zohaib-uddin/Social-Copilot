import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { eq, and } from 'drizzle-orm';
import { db } from '../../../../../lib/db';
import { mediaAssets } from '../../../../../lib/db/schema';

export async function POST(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const session = await auth();
    const userId = session?.userId || 'user_dev';

    const body = await req.json();
    const { transformedUrl, transforms } = body;

    if (!transformedUrl) {
      return NextResponse.json(
        { success: false, error: 'transformedUrl is required' },
        { status: 400 }
      );
    }

    // Update media asset transforms state
    await db
      .update(mediaAssets)
      .set({
        url: transformedUrl,
        transforms: transforms || null,
      })
      .where(and(eq(mediaAssets.id, id), eq(mediaAssets.userId, userId)));

    return NextResponse.json({
      success: true,
      message: 'Media asset transformation state updated successfully.',
    });
  } catch (err: any) {
    console.error('[Media Update API Error]:', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Server-side media transform update failed.' },
      { status: 500 }
    );
  }
}
