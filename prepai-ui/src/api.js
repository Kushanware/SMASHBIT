import { requireSupabase } from './supabaseClient';

function safeJsonParse(value, fallback) {
  if (!value) return fallback;
  if (typeof value === 'object') return value;

  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

/* ─── Daily Quota Constants ───────────────────────────── */
export const DAILY_LIMITS = {
  'resume-analyze': 2,
  'studyplan-generate': 2,
  'interview-start': 3,
  'interview-reply': 20,
};

/* ─── Quota Helpers ───────────────────────────────────── */

/**
 * Check how many times a user has used a feature today.
 * Returns { allowed, used, limit }.
 */
export async function checkDailyQuota(userId, feature) {
  const supabase = requireSupabase();
  const limit = DAILY_LIMITS[feature] ?? 5;
  const today = new Date().toISOString().split('T')[0];

  try {
    const { data } = await supabase
      .from('ai_usage')
      .select('count')
      .eq('user_id', userId)
      .eq('feature', feature)
      .eq('usage_date', today)
      .maybeSingle();

    const used = data?.count ?? 0;
    return { allowed: used < limit, used, limit };
  } catch {
    // Fail-open: allow if we can't check
    return { allowed: true, used: 0, limit };
  }
}

/**
 * Increment usage counter for a feature. Call after a successful AI call.
 */
export async function incrementUsage(userId, feature) {
  const supabase = requireSupabase();
  const today = new Date().toISOString().split('T')[0];

  try {
    const { data: existing } = await supabase
      .from('ai_usage')
      .select('id, count')
      .eq('user_id', userId)
      .eq('feature', feature)
      .eq('usage_date', today)
      .maybeSingle();

    if (existing) {
      await supabase
        .from('ai_usage')
        .update({ count: existing.count + 1 })
        .eq('id', existing.id);
    } else {
      await supabase.from('ai_usage').insert({
        user_id: userId,
        feature,
        usage_date: today,
        count: 1,
      });
    }
  } catch {
    // Non-critical — don't block the user
  }
}

/* ─── Auth Functions ──────────────────────────────────── */

export async function signUpWithEmail({ email, password, name }) {
  const supabase = requireSupabase();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: name || 'Student' },
    },
  });

  if (error) throw error;

  // With email confirmation enabled, signup may return user but no session.
  // In that case auth.uid() is not available yet, so RLS blocks profile writes.
  if (data.user && data.session) {
    await upsertProfile({
      id: data.user.id,
      full_name: name || data.user.user_metadata?.full_name || 'Student',
      email: data.user.email,
    });
  }

  return data;
}

export async function signInWithEmail({ email, password }) {
  const supabase = requireSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}

export async function signInWithGoogle() {
  const supabase = requireSupabase();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: window.location.origin,
    },
  });

  if (error) throw error;
  return data;
}

export async function signOutUser() {
  const supabase = requireSupabase();
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export async function getCurrentSession() {
  const supabase = requireSupabase();
  const timeoutMs = 8000;
  const sessionPromise = supabase.auth.getSession();
  const timeoutPromise = new Promise((_, reject) => {
    setTimeout(() => reject(new Error('Timed out while checking session')), timeoutMs);
  });

  const { data, error } = await Promise.race([sessionPromise, timeoutPromise]);
  if (error) throw error;
  return data.session;
}

export function onAuthStateChange(callback) {
  const supabase = requireSupabase();
  return supabase.auth.onAuthStateChange((_event, session) => callback(session));
}

export function mapAuthUser(user) {
  if (!user) return null;

  return {
    id: user.id,
    email: user.email,
    name: user.user_metadata?.full_name || user.user_metadata?.name || 'Student',
  };
}

/* ─── Profile Functions ───────────────────────────────── */

export async function upsertProfile(profile) {
  const supabase = requireSupabase();

  const { data, error } = await supabase
    .from('profiles')
    .upsert(profile, { onConflict: 'id' })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getProfile(userId) {
  const supabase = requireSupabase();

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

/* ─── Resume Analysis (with quota) ────────────────────── */

export async function analyzeResume({ userId, resumeText, role }) {
  const supabase = requireSupabase();

  // Check daily quota
  const quota = await checkDailyQuota(userId, 'resume-analyze');
  if (!quota.allowed) {
    throw new Error(`QUOTA_EXCEEDED:You've used all ${quota.limit} resume analyses for today. Try again tomorrow.`);
  }

  let aiResult = null;
  try {
    const { data, error } = await supabase.functions.invoke('resume-analyze', {
      body: { resumeText, role },
    });
    if (!error && data) aiResult = data;
  } catch {
    aiResult = null;
  }

  const fallbackFeedback = [
    { type: 'good', text: 'Strong action verbs used in experience section.' },
    { type: 'bad', text: 'Add quantifiable impact for projects and internships.' },
  ];

  const parsedFeedback = safeJsonParse(aiResult?.feedback, fallbackFeedback);
  const atsScore = aiResult?.atsScore ?? 78;

  const record = {
    user_id: userId,
    role,
    resume_text: resumeText,
    ats_score: atsScore,
    feedback: parsedFeedback,
  };

  const { data: saved, error } = await supabase
    .from('resume_analyses')
    .insert(record)
    .select()
    .single();

  if (error) throw error;

  // Increment usage after successful call
  await incrementUsage(userId, 'resume-analyze');

  return {
    atsScore: saved.ats_score,
    feedback: safeJsonParse(saved.feedback, fallbackFeedback),
  };
}

export async function getLatestResumeAnalysis(userId) {
  const supabase = requireSupabase();

  const { data, error } = await supabase
    .from('resume_analyses')
    .select('id, ats_score, feedback, role, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  return {
    id: data.id,
    score: data.ats_score,
    feedback: safeJsonParse(data.feedback, []),
    role: data.role,
    createdAt: data.created_at,
  };
}

export async function listResumeAnalyses(userId, limit = 5) {
  const supabase = requireSupabase();

  const { data, error } = await supabase
    .from('resume_analyses')
    .select('id, ats_score, role, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw error;
  return data || [];
}

/* ─── Interview (with quota) ──────────────────────────── */

export async function startInterview({ userId, type }) {
  const supabase = requireSupabase();

  // Check daily quota
  const quota = await checkDailyQuota(userId, 'interview-start');
  if (!quota.allowed) {
    throw new Error(`QUOTA_EXCEEDED:You've used all ${quota.limit} interview sessions for today. Try again tomorrow.`);
  }

  let firstQuestion = null;
  try {
    const { data, error } = await supabase.functions.invoke('interview-start', {
      body: { type },
    });

    if (!error && data?.question) {
      firstQuestion = data.question;
    }
  } catch {
    firstQuestion = null;
  }

  const question = firstQuestion || `Welcome to your ${type} interview. Tell me about yourself in under 90 seconds.`;

  const { data: session, error } = await supabase
    .from('interview_sessions')
    .insert({ user_id: userId, interview_type: type, status: 'active' })
    .select()
    .single();

  if (error) throw error;

  await supabase.from('interview_messages').insert({
    session_id: session.id,
    role: 'ai',
    content: question,
  });

  // Increment usage after successful start
  await incrementUsage(userId, 'interview-start');

  return {
    sessionId: session.id,
    question,
  };
}

export async function replyInterview({ userId, sessionId, answer }) {
  const supabase = requireSupabase();

  // Check daily quota for replies
  if (userId) {
    const quota = await checkDailyQuota(userId, 'interview-reply');
    if (!quota.allowed) {
      throw new Error(`QUOTA_EXCEEDED:You've reached the reply limit (${quota.limit}/day). Continue tomorrow.`);
    }
  }

  const { error: saveUserError } = await supabase.from('interview_messages').insert({
    session_id: sessionId,
    role: 'user',
    content: answer,
  });

  if (saveUserError) throw saveUserError;

  let aiData = null;
  try {
    const { data, error } = await supabase.functions.invoke('interview-reply', {
      body: { sessionId, answer },
    });

    if (!error && data) {
      aiData = data;
    }
  } catch {
    aiData = null;
  }

  const aiText = aiData?.question || 'Great response. What is one project where you made measurable impact?';
  const aiFeedback = aiData?.feedback || null;
  const aiScore = aiData?.score || null;

  const { error: saveAiError } = await supabase.from('interview_messages').insert({
    session_id: sessionId,
    role: 'ai',
    content: aiText,
  });

  if (saveAiError) throw saveAiError;

  // Increment usage after successful reply
  if (userId) {
    await incrementUsage(userId, 'interview-reply');
  }

  return { question: aiText, feedback: aiFeedback, score: aiScore };
}

export async function getInterviewMessages(sessionId) {
  const supabase = requireSupabase();

  const { data, error } = await supabase
    .from('interview_messages')
    .select('id, role, content, created_at')
    .eq('session_id', sessionId)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return data || [];
}

/* ─── Study Plan (with quota) ─────────────────────────── */

export async function generateStudyPlan({ userId, goal, daysLeft, level }) {
  const supabase = requireSupabase();

  // Check daily quota
  const quota = await checkDailyQuota(userId, 'studyplan-generate');
  if (!quota.allowed) {
    throw new Error(`QUOTA_EXCEEDED:You've used all ${quota.limit} study plan generations for today. Try again tomorrow.`);
  }

  let generatedPlan = null;
  try {
    const { data, error } = await supabase.functions.invoke('studyplan-generate', {
      body: { goal, daysLeft, level },
    });

    if (!error && data?.plan) {
      generatedPlan = data.plan;
    }
  } catch {
    generatedPlan = null;
  }

  const fallbackPlan = [
    { day: 'Week 1', title: 'Data Structures Refresher', desc: 'Cover Arrays, Strings, Linked Lists, and basic recursion.' },
    { day: 'Week 2', title: 'Algorithms Deep Dive', desc: 'Sorting, Searching, Two Pointers, and Binary Search.' },
    { day: 'Week 3', title: 'Advanced Data Structures', desc: 'Trees, Graphs, and Hash Tables.' },
    { day: 'Week 4', title: 'Interview Practice', desc: 'Mock interviews, System Design basics, and behavioral questions.' },
  ];

  const finalPlan = generatedPlan || fallbackPlan;

  const { data, error } = await supabase
    .from('study_plans')
    .insert({
      user_id: userId,
      goal,
      days_left: daysLeft,
      level,
      plan: finalPlan,
    })
    .select()
    .single();

  if (error) throw error;

  // Increment usage after successful generation
  await incrementUsage(userId, 'studyplan-generate');

  return {
    id: data.id,
    plan: safeJsonParse(data.plan, fallbackPlan),
  };
}

export async function getLatestStudyPlan(userId) {
  const supabase = requireSupabase();

  const { data, error } = await supabase
    .from('study_plans')
    .select('id, goal, level, days_left, plan, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  return {
    id: data.id,
    goal: data.goal,
    level: data.level,
    daysLeft: data.days_left,
    plan: safeJsonParse(data.plan, []),
    createdAt: data.created_at,
  };
}

export async function listStudyPlans(userId, limit = 5) {
  const supabase = requireSupabase();

  const { data, error } = await supabase
    .from('study_plans')
    .select('id, goal, level, days_left, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw error;
  return data || [];
}

export async function listInterviewSessions(userId, limit = 5) {
  const supabase = requireSupabase();

  const { data, error } = await supabase
    .from('interview_sessions')
    .select('id, interview_type, status, created_at')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) throw error;
  return data || [];
}

export async function getUserStats(userId) {
  const supabase = requireSupabase();

  const [resumeResult, interviewResult, planResult] = await Promise.all([
    supabase
      .from('resume_analyses')
      .select('ats_score, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1),
    supabase
      .from('interview_sessions')
      .select('id, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
    supabase
      .from('study_plans')
      .select('id, created_at')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(5),
  ]);

  if (resumeResult.error) throw resumeResult.error;
  if (interviewResult.error) throw interviewResult.error;
  if (planResult.error) throw planResult.error;

  const hasResume = Boolean(resumeResult.data?.[0]);
  const hasInterview = (interviewResult.data?.length || 0) > 0;
  const hasPlan = (planResult.data?.length || 0) > 0;
  const completedTasks = [hasResume, hasInterview, hasPlan].filter(Boolean).length;
  const totalTasks = 3;
  const goalPercent = Math.round((completedTasks / totalTasks) * 100);

  return {
    latestResumeScore: resumeResult.data?.[0]?.ats_score || 0,
    interviewCount: interviewResult.data?.length || 0,
    planCount: planResult.data?.length || 0,
    completedTasks,
    totalTasks,
    goalPercent,
  };
}

/* ─── DSA Practice ────────────────────────────────────── */

export async function generateDSAQuestion({ topic, difficulty }) {
  const supabase = requireSupabase();

  let result = null;
  try {
    const { data, error } = await supabase.functions.invoke('dsa-generate', {
      body: { topic, difficulty },
    });
    if (!error && data) {
      result = data;
    }
  } catch (err) {
    console.error("Failed to generate DSA question:", err);
  }

  // Fallback structure in case Gemini or Edge function fails
  if (!result || !result.title) {
    result = {
      title: `Fallback: ${topic} (${difficulty})`,
      desc: `A standard problem about ${topic} at ${difficulty} difficulty.`,
      examples: `Input: [1,2,3]\nOutput: 6\nExplanation: Sum is 6`,
      hint: `Think about how you can iterate optimally.`,
      solution: `function solve(arr) {\n  return arr.reduce((a,b) => a+b, 0);\n}`
    };
  }

  return result;
}

