import { Webhook } from 'svix';
import { headers } from 'next/headers';
import { WebhookEvent } from '@clerk/nextjs/server';
import { db } from '../../../../lib/db';
import { users } from '../../../../lib/db/schema';

export async function POST(req: Request) {
  // SVIX secret key loaded from environmental credentials
  const WEBHOOK_SECRET = process.env.SVIX_SECRET;

  if (!WEBHOOK_SECRET) {
    return new Response('Error: Please specify the SVIX_SECRET environment variable from Clerk Dashboard.', {
      status: 500,
    });
  }

  // Retrieve incoming transaction signature validation headers
  const headerPayload = await headers();
  const svix_id = headerPayload.get('svix-id');
  const svix_timestamp = headerPayload.get('svix-timestamp');
  const svix_signature = headerPayload.get('svix-signature');

  // Terminate execution early if authentication headers are absent
  if (!svix_id || !svix_timestamp || !svix_signature) {
    return new Response('Error: Missing SVIX cryptographic headers.', {
      status: 400,
    });
  }

  // Retrieve underlying payload JSON buffers for signature calculations
  const payload = await req.json();
  const body = JSON.stringify(payload);

  const wh = new Webhook(WEBHOOK_SECRET);
  let evt: WebhookEvent;

  // Perform absolute authenticity verification on transmission metrics
  try {
    evt = wh.verify(body, {
      'svix-id': svix_id,
      'svix-timestamp': svix_timestamp,
      'svix-signature': svix_signature,
    }) as WebhookEvent;
  } catch (err) {
    return new Response('Error: Cryptographic verification of SVIX signature failed.', {
      status: 400,
    });
  }

  const { type: eventType } = evt;

  // Intercept 'user.created' signal to register context in local Neon DB instance
  if (eventType === 'user.created') {
    const { id, email_addresses, first_name, last_name } = evt.data;

    // Retrieve active primary email identifier
    const email = email_addresses?.[0]?.email_address;
    if (!email) {
      return new Response('Error: No valid primary email address detected on user payload.', {
        status: 400,
      });
    }

    const name = [first_name, last_name].filter(Boolean).join(' ') || 'Social Member';

    try {
      // Direct upsert flow to guarantee robust profile creation avoiding replication issues
      await db
        .insert(users)
        .values({
          id: id as string,
          email,
          name,
          createdAt: new Date(),
        })
        .onConflictDoUpdate({
          target: users.id,
          set: {
            email,
            name,
          },
        });

      return new Response('Database synced: User context initialized safely.', { status: 250 });
    } catch (dbError) {
      return new Response('Database operational exception: Sync failure.', { status: 500 });
    }
  }

  return new Response('Signal registered.', { status: 200 });
}
