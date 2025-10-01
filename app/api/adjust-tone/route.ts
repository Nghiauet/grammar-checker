import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.OPENAI_BASE_URL,
});

export async function POST(request: NextRequest) {
  try {
    const { text, tone } = await request.json();

    if (!text || !text.trim()) {
      return NextResponse.json(
        { error: 'Text is required' },
        { status: 400 }
      );
    }

    if (!tone) {
      return NextResponse.json(
        { error: 'Tone is required' },
        { status: 400 }
      );
    }

    const completion = await openai.chat.completions.create({
      model: process.env.MODEL_NAME || 'gemini-2.5-flash',
      messages: [
        {
          role: 'system',
          content: 'You are a helpful writing assistant that rewrites text in different tones while maintaining the core message.',
        },
        {
          role: 'user',
          content: `Rewrite this text in a ${tone.toLowerCase()} tone while maintaining the core message. Keep it natural and appropriate for the tone.

Text: "${text}"

Respond ONLY with the rewritten text, nothing else.`,
        },
      ],
      temperature: 0.7,
    });

    const rewrittenText = completion.choices[0].message.content?.trim() || text;

    return NextResponse.json({ rewrittenText });
  } catch (error) {
    console.error('Error adjusting tone:', error);
    return NextResponse.json(
      { error: 'Failed to adjust tone' },
      { status: 500 }
    );
  }
}
