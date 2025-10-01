import { NextRequest, NextResponse } from 'next/server';
import OpenAI from 'openai';

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  baseURL: process.env.OPENAI_BASE_URL,
});

export async function POST(request: NextRequest) {
  try {
    const { text } = await request.json();

    if (!text || !text.trim()) {
      return NextResponse.json(
        { error: 'Text is required' },
        { status: 400 }
      );
    }

    const completion = await openai.chat.completions.create({
      model: process.env.MODEL_NAME || 'gemini-2.5-flash',
      messages: [
        {
          role: 'system',
          content: 'You are a helpful English tutor for language learners. You analyze text for grammar, spelling, and punctuation errors and provide clear explanations.',
        },
        {
          role: 'user',
          content: `Analyze this text for grammar, spelling, and punctuation errors.

Text: "${text}"

Respond ONLY with valid JSON in this exact format (no markdown, no backticks):
{
  "correctedText": "the fully corrected text",
  "corrections": [
    {
      "original": "the incorrect phrase",
      "corrected": "the correct phrase",
      "explanation": "clear explanation of why it's wrong and what rule applies",
      "type": "grammar|spelling|punctuation"
    }
  ],
  "tips": [
    "practical tip 1 to help avoid this mistake in future",
    "practical tip 2 to help avoid this mistake in future"
  ]
}

IMPORTANT:
- If the text is already perfect, set "correctedText" to the original text and use empty arrays for corrections and tips
- Keep explanations simple and educational for English learners
- Focus on the most important corrections
- Provide 2-4 practical tips based on the common mistakes found
- DO NOT OUTPUT ANYTHING OTHER THAN VALID JSON`,
        },
      ],
      temperature: 0.3,
      response_format: { type: 'json_object' },
    });

    const responseText = completion.choices[0].message.content;
    const result = JSON.parse(responseText || '{}');

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error checking grammar:', error);
    return NextResponse.json(
      { error: 'Failed to check grammar' },
      { status: 500 }
    );
  }
}
