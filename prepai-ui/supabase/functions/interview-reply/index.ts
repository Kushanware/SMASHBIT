import { corsHeaders, generateGeminiJson, jsonResponse } from '../_shared/gemini.ts';
import { normalizeInput, hashInput, checkCache, saveCache } from '../_shared/cache.ts';

type InterviewReplyResponse = {
  question: string;
  feedback?: string;
  score?: number;
};

const fallbackReply: InterviewReplyResponse = {
  question: 'Great response. What is one project where you made measurable impact?',
  feedback: 'Keep your answer structured with context, action, and result.',
  score: 8,
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders() });
  }

  try {
    const { sessionId, answer } = await req.json();

    if (!answer || typeof answer !== 'string') {
      return jsonResponse({ error: 'answer is required' }, { status: 400 });
    }

    // ── Cache-First: check for similar answers ────────
    const normalized = normalizeInput('interview-reply', {
      answer: answer.slice(0, 500), // Use first 500 chars for cache key
    });
    const inputHash = await hashInput(normalized);
    const cached = await checkCache('interview-reply', inputHash);

    if (cached) {
      console.log('Cache HIT for interview-reply');
      return jsonResponse(cached);
    }

    console.log('Cache MISS for interview-reply — calling Gemini');

    // ── Gemini call ───────────────────────────────────
    const prompt = [
      'You are a mock interview coach.',
      'Given the candidate answer, return JSON only in this form:',
      '{"question": string, "feedback": string, "score": number}',
      'Rules:',
      '- Give one follow-up question.',
      '- Feedback should be short, actionable, and supportive.',
      '- Score the answer out of 10 based on clarity, structure, and confidence.',
      '- Use the session context if helpful, but keep the response concise.',
      `Session ID: ${sessionId || 'unknown'}`,
      '',
      'Candidate answer:',
      answer.slice(0, 6000),
    ].join('\n');

    const generated = await generateGeminiJson<InterviewReplyResponse>(prompt, {
      temperature: 0.5,
      maxOutputTokens: 260,
    });

    const question = typeof generated?.question === 'string' && generated.question.trim()
      ? generated.question.trim()
      : fallbackReply.question;
    const feedback = typeof generated?.feedback === 'string' && generated.feedback.trim()
      ? generated.feedback.trim()
      : fallbackReply.feedback;
    const score = typeof generated?.score === 'number' ? generated.score : fallbackReply.score;

    const result = { question, feedback, score };

    // ── Save to cache ─────────────────────────────────
    await saveCache('interview-reply', inputHash, answer.slice(0, 200), result);

    return jsonResponse(result);
  } catch (error) {
    console.error('interview-reply error', error);
    return jsonResponse(fallbackReply, { status: 200 });
  }
});
