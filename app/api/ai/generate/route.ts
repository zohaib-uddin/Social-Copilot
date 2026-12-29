import { NextResponse } from 'next/server';
import { auth } from '@clerk/nextjs/server';
import { GoogleGenAI, Type } from '@google/genai';
import { z } from 'zod';

const GenerateCaptionSchema = z.object({
  prompt: z.string().min(1, 'Prompt is required'),
  platform: z.string().min(1, 'Platform is required'),
  tone: z.string().optional().default('Engaging'),
});

// Initialize Gemini Client with standard telemetry headers
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

export async function POST(req: Request) {
  try {
    const session = await auth();
    const userId = session?.userId || 'user_dev';

    const body = await req.json();
    const validated = GenerateCaptionSchema.parse(body);
    const { prompt, platform, tone } = validated;

    if (!process.env.GEMINI_API_KEY) {
      return NextResponse.json(
        {
          success: false,
          error: 'Gemini API key is not configured in environment variables.',
        },
        { status: 500 }
      );
    }

    // Platform-specific instructions
    let platformRules = '';
    if (platform.toLowerCase() === 'twitter' || platform.toLowerCase() === 'x') {
      platformRules = 'Generate a short copy of maximum 280 characters. Include 1-2 relevant hashtags, and keep it extremely punchy. Make it highly engaging or formatted as a thread opener.';
    } else if (platform.toLowerCase() === 'youtube') {
      platformRules = 'Generate a catchy Video Title (first line) followed by an SEO-optimized description text, containing relevant hashtags, key timestamps ideas, and a call-to-action like subscribing.';
    } else if (platform.toLowerCase() === 'instagram') {
      platformRules = 'Use visual spacing with clean line breaks, add relevant emoticons throughout the copy, and append a list of 5-10 popular, relevant hashtags at the very bottom.';
    } else if (platform.toLowerCase() === 'linkedin') {
      platformRules = 'Use a professional, insightful and value-driven tone. Organize the point using bullet points if helpful, add industry keywords, and trigger professional curiosity or networking conversations.';
    } else {
      platformRules = 'Create a highly engaging, platform-optimized post suitable for social media consumption.';
    }

    const systemInstruction = `You are a professional social media expert and creative editor. 
Your objective is to generate highly engaging, platform-optimized captions for social media sharing based on user prompts.
Follow these specific rules:
Tone guidelines: The writer has requested a "${tone}" tone.
Platform guidelines: ${platformRules}

Provide alternative suggestions/titles or alternative hashtag options as separate suggestions in the output array.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash',
      contents: `Generate a social media post/caption for the prompt: "${prompt}"`,
      config: {
        systemInstruction,
        temperature: 0.8,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            caption: {
              type: Type.STRING,
              description: 'The main optimized social media caption or content matching the prompt and platform constraints.',
            },
            suggestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'A list of 2-3 alternative hooks, headline options, or key hashtags suggestions.',
            },
          },
          required: ['caption'],
        },
      },
    });

    const responseText = response.text;
    if (!responseText) {
      throw new Error('Received empty response from the Gemini API.');
    }

    const data = JSON.parse(responseText.trim());

    return NextResponse.json({
      success: true,
      caption: data.caption,
      suggestions: data.suggestions || [],
    });
  } catch (err: any) {
    console.error('[Gemini Caption Generator API Error]:', err);
    return NextResponse.json(
      {
        success: false,
        error: err?.message || 'Failed to generate captions. Please try again.',
      },
      { status: 500 }
    );
  }
}
