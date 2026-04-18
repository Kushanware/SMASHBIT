import { corsHeaders, generateGeminiJson, jsonResponse } from '../_shared/gemini.ts';

type ResumeFeedback = {
  type: 'good' | 'bad';
  text: string;
};

type ResumeResponse = {
  atsScore: number;
  feedback: ResumeFeedback[];
};

const fallbackResponse: ResumeResponse = {
  atsScore: 78,
  feedback: [
    { type: 'good', text: 'Strong action verbs used in experience section.' },
    { type: 'bad', text: 'Add quantifiable impact for projects and internships.' },
  ],
};

function normalizeFeedback(value: unknown): ResumeFeedback[] {
  if (!Array.isArray(value)) return fallbackResponse.feedback;

  const feedback: ResumeFeedback[] = value
    .map((item): ResumeFeedback => ({
      type: item?.type === 'good' ? 'good' : 'bad',
      text: typeof item?.text === 'string' ? item.text.trim() : '',
    }))
    .filter((item) => item.text.length > 0)
    .slice(0, 6);

  return feedback.length ? feedback : fallbackResponse.feedback;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders() });
  }

  try {
    const { resumeText, role } = await req.json();

    if (!resumeText || typeof resumeText !== 'string') {
      return jsonResponse({ error: 'resumeText is required' }, { status: 400 });
    }

    const prompt = [
      'You are an ATS resume reviewer for placement prep.',
      `Target role: ${role || 'software developer'}.`,
      'Review the resume and return JSON with these fields:',
      '{"atsScore": number from 0 to 100, "feedback": [{"type": "good" | "bad", "text": string}]}',
      'Guidelines:',
      '- Keep feedback specific and practical.',
      '- Include 4 to 6 concise feedback items.',
      '- Include at least 2 role-specific weaknesses (type="bad") based on missing skills/keywords for the target role.',
      '- Mention concrete role gaps such as project depth, impact metrics, domain tools, or stack alignment when relevant.',
      '- Score should reflect overall ATS readiness.',
      '',
      'Resume text:',
      resumeText.slice(0, 12000),
    ].join('\n');

    const generated = await generateGeminiJson<ResumeResponse>(prompt, {
      temperature: 0.3,
      maxOutputTokens: 900,
    });

    const atsScore = Number.isFinite(generated?.atsScore) ? Math.max(0, Math.min(100, Math.round(generated.atsScore))) : fallbackResponse.atsScore;
    const feedback = normalizeFeedback(generated?.feedback);

    return jsonResponse({
      atsScore,
      feedback,
    });
  } catch (error) {
    console.error('resume-analyze error', error);
    return jsonResponse(fallbackResponse, { status: 200 });
  }
});
