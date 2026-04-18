import { requireSupabase } from './supabaseClient';

export async function generateDSARoadmap({ resumeText, role, atsScore, feedback, targetCompany }) {
  const supabase = requireSupabase();

  let result = null;
  try {
    const { data, error } = await supabase.functions.invoke('dsa-roadmap-generate', {
      body: {
        resumeText,
        role,
        atsScore,
        feedback,
        targetCompany,
      },
    });

    if (!error && data) {
      result = data;
    }
  } catch (err) {
    console.error('Failed to generate DSA roadmap:', err);
  }

  if (!result || !Array.isArray(result.phases)) {
    result = {
      title: 'Resume-Based DSA Roadmap',
      summary: 'Practice question patterns that match your resume strengths and gaps.',
      phases: [
        {
          phase: 'Week 1',
          focus: 'Arrays, Strings, Hash Maps',
          difficulty: 'Easy to Medium',
          questionTypes: ['Two Sum variants', 'Frequency counting', 'Sliding window basics'],
          reason: 'Build speed with the most common interview patterns.',
        },
        {
          phase: 'Week 2',
          focus: 'Linked Lists, Stacks, Queues, Recursion',
          difficulty: 'Medium',
          questionTypes: ['Reverse linked list', 'Valid parentheses', 'Recursion and backtracking'],
          reason: 'Strengthen implementation and pointer manipulation.',
        },
        {
          phase: 'Week 3',
          focus: 'Trees and Binary Search Trees',
          difficulty: 'Medium to Hard',
          questionTypes: ['Tree traversal', 'Lowest common ancestor', 'BST operations'],
          reason: 'These are frequent for strong placement interviews.',
        },
        {
          phase: 'Week 4',
          focus: 'Graphs and Dynamic Programming',
          difficulty: 'Hard',
          questionTypes: ['BFS/DFS', 'Shortest path', '1D/2D DP basics'],
          reason: 'These help you handle advanced interview rounds.',
        },
      ],
    };
  }

  return result;
}
