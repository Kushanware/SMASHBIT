import { corsHeaders, generateGeminiJson, jsonResponse } from '../_shared/gemini.ts';
import { normalizeInput, hashInput, checkCache, saveCache } from '../_shared/cache.ts';

type InterviewResponse = {
  question: string;
};

const fallbackQuestions: Record<string, string> = {
  hr: 'Tell me about yourself and why you are interested in this role.',
  technical: 'Explain a project where you solved a hard technical problem.',
  'role-based': 'How would your skills help you succeed in this role?',
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders() });
  }

  try {
    const { type } = await req.json();
    const interviewType = typeof type === 'string' ? type : 'technical';

    // ── Cache-First: check for cached opening question ─
    const normalized = normalizeInput('interview-start', { type: interviewType });
    const inputHash = await hashInput(normalized);
    const cached = await checkCache('interview-start', inputHash);

    if (cached) {
      console.log('Cache HIT for interview-start');
      return jsonResponse(cached);
    }

    console.log('Cache MISS for interview-start — calling Gemini');

    // ── Gemini call ───────────────────────────────────
    const prompt = [
      'You are an interview coach for placement prep.',
      `Interview type: ${interviewType}.`,
      'Return JSON only in this form:',
      '{"question": string}',
      'Rules:',
      '- Ask exactly one interview question.',
      '- Keep it concise and practical.',
      '- Make the question appropriate for the interview type.',
    ].join('\n');

    const generated = await generateGeminiJson<InterviewResponse>(prompt, {
      temperature: 0.5,
      maxOutputTokens: 220,
    });

    const question = typeof generated?.question === 'string' && generated.question.trim()
      ? generated.question.trim()
      : fallbackQuestions[interviewType] || fallbackQuestions.technical;

    const result = { question };

    // ── Save to cache ─────────────────────────────────
    await saveCache('interview-start', inputHash, `type=${interviewType}`, result);

    return jsonResponse(result);
  } catch (error) {
    console.error('interview-start error', error);
    const fallbackQuestion = fallbackQuestions.technical;
    return jsonResponse({ question: fallbackQuestion }, { status: 200 });
  }
});
