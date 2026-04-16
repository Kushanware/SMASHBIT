import { corsHeaders, generateGeminiJson, jsonResponse } from '../_shared/gemini.ts';

type InterviewReplyResponse = {
  question: string;
  feedback?: string;
};

const fallbackReply: InterviewReplyResponse = {
  question: 'Great response. What is one project where you made measurable impact?',
  feedback: 'Keep your answer structured with context, action, and result.',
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

    const prompt = [
      'You are a mock interview coach.',
      'Given the candidate answer, return JSON only in this form:',
      '{"question": string, "feedback": string}',
      'Rules:',
      '- Give one follow-up question.',
      '- Feedback should be short, actionable, and supportive.',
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

    return jsonResponse({ question, feedback });
  } catch (error) {
    console.error('interview-reply error', error);
    return jsonResponse(fallbackReply, { status: 200 });
  }
});
