import { requireSupabase } from './supabaseClient';

export async function generateDSAQuestion({ topic, difficulty, roadmapFocus = '', roadmapPhase = '', questionTypes = [], roadmapReason = '', role = '', targetCompany = '' }) {
  const supabase = requireSupabase();

  let result = null;
  try {
    const { data, error } = await supabase.functions.invoke('dsa-generate', {
      body: {
        topic,
        difficulty,
        roadmapFocus,
        roadmapPhase,
        questionTypes,
        roadmapReason,
        role,
        targetCompany,
      },
    });

    if (!error && data) {
      result = data;
    }
  } catch (err) {
    console.error('Failed to generate DSA question:', err);
  }

  if (!result || !result.title) {
    result = {
      title: `Fallback: ${topic} (${difficulty})`,
      desc: `A standard problem about ${topic} at ${difficulty} difficulty.`,
      examples: `Input: [1,2,3]\nOutput: 6\nExplanation: Sum is 6`,
      hint: `Think about how you can iterate optimally.`,
      solution: `function solve(arr) {\n  return arr.reduce((a,b) => a+b, 0);\n}`,
      roadmapPhase: roadmapPhase || 'Core Practice',
      roadmapFocus: roadmapFocus || topic,
      cached: false,
    };
  }

  return result;
}
