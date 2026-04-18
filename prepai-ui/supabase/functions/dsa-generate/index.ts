import { corsHeaders, generateGeminiJson, jsonResponse } from '../_shared/gemini.ts';
import { normalizeInput, hashInput, checkCache, saveCache } from '../_shared/cache.ts';

type DSAResponse = {
  title: string;
  desc: string;
  examples: string;
  hint: string;
  solution: string;
};

const fallbackDSA: DSAResponse = {
  title: "Two Sum (Fallback)",
  desc: "Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.",
  examples: "Input: nums = [2,7,11,15], target = 9\nOutput: [0,1]",
  hint: "A brute force solution takes O(n^2) time. Can you do it in O(n) using a Hash Table?",
  solution: `function twoSum(nums, target) {
  const map = new Map();
  for (let i = 0; i < nums.length; i++) {
    const complement = target - nums[i];
    if (map.has(complement)) {
      return [map.get(complement), i];
    }
    map.set(nums[i], i);
  }
  return [];
}`
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', {
      status: 204,
      headers: corsHeaders(),
    });
  }

  try {
    const { topic, difficulty, weak_topics, roadmapFocus, roadmapPhase, questionTypes, roadmapReason, role, targetCompany } = await req.json();

    if (!topic || !difficulty) {
      return jsonResponse({ error: 'topic and difficulty are required' }, { status: 400 });
    }

    const normalized = normalizeInput('dsa-generate', {
      topic,
      difficulty,
      weak_topics: weak_topics || '',
      roadmapFocus: roadmapFocus || '',
      roadmapPhase: roadmapPhase || '',
      questionTypes: Array.isArray(questionTypes) ? questionTypes.join(',') : '',
      roadmapReason: roadmapReason || '',
      role: role || '',
      targetCompany: targetCompany || '',
    });
    const inputHash = await hashInput(normalized);

    // Return cached question when the same request input is repeated.
    const cached = await checkCache('dsa-generate', inputHash);
    if (cached) {
      return jsonResponse({
        ...(cached as DSAResponse),
        cached: true,
      });
    }

    // ── Gemini call ───────────────────────────────────
    const prompt = [
      'You are an expert technical interviewer at a top tech company.',
      role ? `Candidate target role or goal: ${role}.` : '',
      targetCompany ? `Target company or exam: ${targetCompany}.` : '',
      `Generate a ${difficulty} Data Structures and Algorithms interview question about ${topic}.`,
      roadmapPhase ? `Use the roadmap phase: ${roadmapPhase}.` : '',
      roadmapFocus ? `The roadmap focus is: ${roadmapFocus}.` : '',
      Array.isArray(questionTypes) && questionTypes.length > 0 ? `Question patterns to prefer: ${questionTypes.join(', ')}.` : '',
      roadmapReason ? `Roadmap reason: ${roadmapReason}.` : '',
      weak_topics ? `The user is specifically weak in: ${weak_topics}. Try to incorporate concepts touching on these weak areas if relevant.` : '',
      'Return EXACTLY ONE JSON object matching this schema without any markdown blocks:',
      '{',
      '  "title": "A short standard problem title (e.g. Merge K Sorted Lists)",',
      '  "desc": "The complete problem description. State instructions clearly.",',
      '  "examples": "2 or 3 examples with Input, Output, and Explanation.",',
      '  "hint": "A strategic hint without giving away the complete solution.",',
      '  "solution": "The best optimal solution explained, followed by a clean snippet of code in Javascript or Python."',
      '}'
    ].filter(Boolean).join('\n');

    const result = await generateGeminiJson<DSAResponse>(prompt, {
      temperature: 0.8, // Slightly lower than 0.9 for better JSON stability, but still creative
      maxOutputTokens: 1500,
    });

    if (!result || !result.title || !result.desc) {
      throw new Error("Invalid format returned from Gemini");
    }

    await saveCache('dsa-generate', inputHash, normalized, result);

    return jsonResponse({
      ...result,
      cached: false,
      roadmapPhase: roadmapPhase || '',
      roadmapFocus: roadmapFocus || '',
    });
  } catch (error) {
    console.error('dsa-generate error', error);
    return jsonResponse(
      {
        ...fallbackDSA,
        cached: false,
        roadmapPhase: '',
        roadmapFocus: '',
      },
      { status: 200 },
    );
  }
});
