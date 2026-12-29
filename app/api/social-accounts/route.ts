import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { eq, and } from 'drizzle-orm';
import { db } from '../../../lib/db';
import { socialAccounts } from '../../../lib/db/schema';
import { decrypt } from '../../../lib/oauth/crypto';

export async function GET() {
  try {
    const session = await auth();
    const userId = session?.userId || 'user_dev';

    const accounts = await db
      .select()
      .from(socialAccounts)
      .where(
        and(
          eq(socialAccounts.userId, userId),
          eq(socialAccounts.isConnected, true)
        )
      );

    return NextResponse.json({ success: true, accounts });
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Failed to query active social accounts';
    return NextResponse.json({ success: false, error: errMsg }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const session = await auth();
    const userId = session?.userId || 'user_dev';

    const { platform } = await req.json();
    if (!platform) {
      return NextResponse.json({ success: false, error: 'Platform identifier is required.' }, { status: 400 });
    }

    // 1. Fetch connected account to obtain token for revocation
    const [account] = await db
      .select()
      .from(socialAccounts)
      .where(
        and(
          eq(socialAccounts.userId, userId),
          eq(socialAccounts.platform, platform)
        )
      );

    if (account && account.platform === 'youtube' && account.accessToken) {
      try {
        const token = decrypt(account.accessToken);
        // Best effort token revocation
        await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(token)}`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
        });
      } catch (revErr) {
        console.warn('[social-accounts] Token revocation warning:', revErr);
      }
    }

    // 2. Update the row to set isConnected = false and clear tokens
    await db
      .update(socialAccounts)
      .set({
        isConnected: false,
        accessToken: '',
        refreshToken: null,
        expiresAt: null
      })
      .where(
        and(
          eq(socialAccounts.userId, userId),
          eq(socialAccounts.platform, platform.toLowerCase())
        )
      );

    return NextResponse.json({ success: true, message: `Successfully disconnected and updated ${platform} connection to inactive status.` });
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Failed to disconnect social account';
    return NextResponse.json({ success: false, error: errMsg }, { status: 500 });
  }
}
