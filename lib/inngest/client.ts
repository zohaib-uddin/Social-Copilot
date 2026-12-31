import 'dotenv/config';
import { Inngest } from 'inngest';

const isLocalDev = process.env.INNGEST_DEV === '1' && process.env.NODE_ENV !== 'production';

// Initialize Inngest client with application ID "social-copilot"
export const inngest = new Inngest({
  id: 'social-copilot',
  eventKey: process.env.INNGEST_EVENT_KEY?.trim() || undefined,
  isDev: isLocalDev,
});
