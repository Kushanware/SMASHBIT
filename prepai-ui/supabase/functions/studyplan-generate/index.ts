import { corsHeaders, generateGeminiJson, jsonResponse } from '../_shared/gemini.ts';
import { normalizeInput, hashInput, checkCache, saveCache } from '../_shared/cache.ts';

type StudyPlanItem = {
  day: string;
  title: string;
  desc: string;
};

type StudyPlanResponse = {
  plan: StudyPlanItem[];
};

const fallbackPlan: StudyPlanItem[] = [
  { day: 'Week 1', title: 'Data Structures Refresher', desc: 'Cover Arrays, Strings, Linked Lists, and recursion basics.' },
  { day: 'Week 2', title: 'Algorithms Deep Dive', desc: 'Sorting, searching, two pointers, and binary search.' },
  { day: 'Week 3', title: 'Advanced Data Structures', desc: 'Trees, graphs, heaps, and hash tables.' },
  { day: 'Week 4', title: 'Interview Practice', desc: 'Mock interviews, timed problem solving, and review.' },
];

function normalizePlan(value: unknown): StudyPlanItem[] {
  if (!Array.isArray(value)) return fallbackPlan;

  const plan = value
    .map((item, index) => ({
      day: typeof item?.day === 'string' && item.day.trim() ? item.day.trim() : `Step ${index + 1}`,
      title: typeof item?.title === 'string' && item.title.trim() ? item.title.trim() : 'Study Focus',
      desc: typeof item?.desc === 'string' && item.desc.trim() ? item.desc.trim() : 'Review the topic and practice problems.',
    }))
    .slice(0, 6);

  return plan.length ? plan : fallbackPlan;
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders() });
  }

  try {
    const { goal, daysLeft, level } = await req.json();

    if (!goal || typeof goal !== 'string') {
      return jsonResponse({ error: 'goal is required' }, { status: 400 });
    }

    // ── Cache-First: normalize and check ──────────────
    const normalized = normalizeInput('studyplan-generate', {
      goal,
      daysLeft: daysLeft ?? 30,
      level: level || 'beginner',
    });
    const inputHash = await hashInput(normalized);
    const cached = await checkCache('studyplan-generate', inputHash);

    if (cached) {
      console.log('Cache HIT for studyplan-generate');
      return jsonResponse(cached);
    }

    console.log('Cache MISS for studyplan-generate — calling Gemini');

    // ── Gemini call ───────────────────────────────────
    const prompt = [
      'You are a placement prep planner.',
      'Create a compact study roadmap and return JSON only in this form:',
      '{"plan": [{"day": string, "title": string, "desc": string}]}',
      'Rules:',
      '- Make 4 to 6 plan items.',
      '- Keep each item practical and specific.',
      '- Balance revision, practice, and interview prep.',
      `Goal: ${goal}`,
      `Days left: ${daysLeft ?? 'unknown'}`,
      `Level: ${level || 'beginner'}`,
    ].join('\n');

    const generated = await generateGeminiJson<StudyPlanResponse>(prompt, {
      temperature: 0.4,
      maxOutputTokens: 900,
    });

    const plan = normalizePlan(generated?.plan);
    const result = { plan };

    // ── Save to cache ─────────────────────────────────
    const preview = `goal=${goal} level=${level} days=${daysLeft}`;
    await saveCache('studyplan-generate', inputHash, preview, result);

    return jsonResponse(result);
  } catch (error) {
    console.error('studyplan-generate error', error);
    return jsonResponse({ plan: fallbackPlan }, { status: 200 });
  }
});
