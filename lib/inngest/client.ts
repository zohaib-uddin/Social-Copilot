import 'dotenv/config';
import { Inngest } from 'inngest';

// Initialize Inngest client with application ID "social-copilot"
export const inngest = new Inngest({
  id: 'social-copilot',
  eventKey: process.env.INNGEST_EVENT_KEY || undefined,
});
