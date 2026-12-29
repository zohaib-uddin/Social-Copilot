import { GoogleGenAI } from '@google/genai';

let aiClient: GoogleGenAI | null = null;

function getAiClient(): GoogleGenAI | null {
  if (!aiClient) {
    const key = process.env.GEMINI_API_KEY;
    if (!key) {
      console.warn('[Gemini Client] GEMINI_API_KEY is not defined. Falling back to template-based replies.');
      return null;
    }
    aiClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });
  }
  return aiClient;
}

interface GenerateReplyParams {
  brandName: string;
  platform: string;
  postContent?: string;
  commenterName: string;
  commentText: string;
  replyTemplate: string;
}

/**
 * Generates an AI comment reply using Gemini with fallback capabilities.
 */
export async function generateAiReply({
  brandName,
  platform,
  postContent = 'N/A',
  commenterName,
  commentText,
  replyTemplate,
}: GenerateReplyParams): Promise<string> {
  const client = getAiClient();
  
  if (!client) {
    // Elegant fallback: replace templates variables manually
    let fallback = replyTemplate;
    fallback = fallback.replace(/{commenter}/gi, commenterName);
    fallback = fallback.replace(/{brand}/gi, brandName);
    fallback = fallback.replace(/{platform}/gi, platform);
    if (fallback.includes('{')) {
      // General regex replacement for other curly braces if any
      fallback = fallback.replace(/\{[^}]+\}/g, '');
    }
    return fallback || `Hi ${commenterName}! Thanks for your comment! We appreciate your engagement.`;
  }

  try {
    const systemPrompt = `You are an intelligent social media manager for ${brandName}.
Your task is to automatically reply to a comment on our ${platform} page/channel.

CONTEXT:
Post Content/Topic: ${postContent}
Commenter Name: ${commenterName}
Comment: ${commentText}
Response Template/Guidelines: ${replyTemplate}

REQUIREMENTS:
1. Stay strictly aligned with the tone and instructions in the Response Template/Guidelines.
2. If the guidelines or template specify static phrases or variables (e.g. {commenter}), resolve and write them dynamically.
3. Keep the reply friendly, conversational, and concise (under 250 characters).
4. Do not include hashtags unless specifically requested.
5. Provide ONLY the final reply text. Do not wrap in quotes. No explanations or extra metadata.`;

    const response = await client.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: systemPrompt,
    });

    const reply = response.text?.trim() || '';
    // Clean potential quotes
    return reply.replace(/^["']|["']$/g, '').trim();

  } catch (err) {
    console.error('[Gemini AI Reply Error] Failed to generate AI reply:', err);
    // Fallback on error
    let fallback = replyTemplate;
    fallback = fallback.replace(/{commenter}/gi, commenterName);
    return fallback || `Hi ${commenterName}! Thanks for reaching out. We've received your comment!`;
  }
}
