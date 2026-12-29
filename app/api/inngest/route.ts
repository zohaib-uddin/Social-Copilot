import { serve } from 'inngest/next';
import { inngest } from '../../../lib/inngest/client';
import { publishPost, checkScheduledPosts } from '../../../lib/inngest/functions';

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [
    publishPost,
    checkScheduledPosts,
  ],
});
