import { corsHeaders, generateGeminiJson, jsonResponse } from '../_shared/gemini.ts';
import { normalizeInput, hashInput, checkCache, saveCache } from '../_shared/cache.ts';

type RoadmapPhase = {
  phase: string;
  focus: string;
  difficulty: string;
  questionTypes: string[];
  reason: string;
};

type DsaRoadmapResponse = {
  title: string;
  summary: string;
  phases: RoadmapPhase[];
};

const fallbackRoadmap: DsaRoadmapResponse = {
  title: 'Resume-Based DSA Roadmap',
  summary: 'Start with core patterns, then move into trees, graphs, and dynamic programming.',
  phases: [
    {
      phase: 'Week 1',
      focus: 'Arrays, Strings, Hash Maps',
      difficulty: 'Easy to Medium',
      questionTypes: ['Two Sum variants', 'Frequency counting', 'Sliding window basics'],
      reason: 'These are the fastest wins and appear often in screening rounds.',
    },
    {
      phase: 'Week 2',
      focus: 'Linked Lists, Stacks, Queues, Recursion',
      difficulty: 'Medium',
      questionTypes: ['Reverse linked list', 'Valid parentheses', 'Recursion and backtracking'],
      reason: 'These build implementation confidence and pattern recognition.',
    },
    {
      phase: 'Week 3',
      focus: 'Trees and Binary Search Trees',
      difficulty: 'Medium to Hard',
      questionTypes: ['Tree traversal', 'Lowest common ancestor', 'BST operations'],
      reason: 'Tree questions are common in product-company interviews.',
    },
    {
      phase: 'Week 4',
      focus: 'Graphs and Dynamic Programming',
      difficulty: 'Hard',
      questionTypes: ['BFS/DFS', 'Shortest path', '1D/2D DP basics'],
      reason: 'These help you prepare for advanced interview rounds.',
    },
  ],
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      status: 204,
      headers: corsHeaders(),
    });
  }

  try {
    const { resumeText, role, atsScore, feedback, targetCompany } = await req.json();

    if (!resumeText || typeof resumeText !== 'string') {
      return jsonResponse({ error: 'resumeText is required' }, { status: 400 });
    }

    const feedbackText = Array.isArray(feedback)
      ? feedback
          .map((item) => `${item?.type || 'note'}: ${item?.text || ''}`.trim())
          .filter(Boolean)
          .join(' | ')
      : String(feedback || '');

    const normalized = normalizeInput('dsa-roadmap-generate', {
      resumeText,
      role: role || '',
      atsScore: typeof atsScore === 'number' ? atsScore : 0,
      feedbackText,
      targetCompany: targetCompany || '',
    });
    const inputHash = await hashInput(normalized);

    const cached = await checkCache('dsa-roadmap-generate', inputHash);
    if (cached) {
      return jsonResponse({
        ...(cached as DsaRoadmapResponse),
        cached: true,
      });
    }

    const prompt = [
      'You are an expert interview coach for software engineering placement prep.',
      'Analyze the resume and generate a practical DSA roadmap that tells the student what question types to solve first.',
      `Target role: ${role || 'Software Developer'}.`,
      targetCompany ? `Target company: ${targetCompany}.` : '',
      typeof atsScore === 'number' ? `Latest ATS score: ${Math.round(atsScore)}.` : '',
      feedbackText ? `Resume feedback: ${feedbackText}.` : '',
      'Return EXACTLY ONE JSON object with this schema and no markdown:',
      '{',
      '  "title": "Resume-Based DSA Roadmap",',
      '  "summary": "1-2 concise sentences describing the priority order of DSA prep.",',
      '  "phases": [',
      '    {',
      '      "phase": "Week 1",',
      '      "focus": "Core topic cluster",',
      '      "difficulty": "Easy to Medium",',
      '      "questionTypes": ["Type 1", "Type 2"],',
      '      "reason": "Why this should be solved first."',
      '    }',
      '  ]',
      '}',
      'Rules:',
      '- Give 4 phases max.',
      '- Keep questionTypes practical and interview-oriented.',
      '- Prefer common patterns like arrays, hashing, two pointers, stacks, linked lists, trees, graphs, and dynamic programming.',
      '- Make the roadmap reflect the resume strengths and weak areas.',
      '',
      'Resume text:',
      resumeText.slice(0, 12000),
    ].filter(Boolean).join('\n');

    const generated = await generateGeminiJson<DsaRoadmapResponse>(prompt, {
      temperature: 0.35,
      maxOutputTokens: 1200,
    });

    if (!generated || !generated.title || !generated.summary || !Array.isArray(generated.phases)) {
      throw new Error('Invalid roadmap format returned from Gemini');
    }

    const phases = generated.phases
      .filter((phase) => phase && typeof phase.phase === 'string' && typeof phase.focus === 'string')
      .map((phase) => ({
        phase: phase.phase,
        focus: phase.focus,
        difficulty: typeof phase.difficulty === 'string' ? phase.difficulty : 'Medium',
        questionTypes: Array.isArray(phase.questionTypes) ? phase.questionTypes.filter((item) => typeof item === 'string') : [],
        reason: typeof phase.reason === 'string' ? phase.reason : '',
      }));

    const result: DsaRoadmapResponse = {
      title: generated.title,
      summary: generated.summary,
      phases: phases.length ? phases : fallbackRoadmap.phases,
    };

    await saveCache('dsa-roadmap-generate', inputHash, normalized, result);

    return jsonResponse({
      ...result,
      cached: false,
    });
  } catch (error) {
    console.error('dsa-roadmap-generate error', error);
    return jsonResponse({
      ...fallbackRoadmap,
      cached: false,
    }, { status: 200 });
  }
});
