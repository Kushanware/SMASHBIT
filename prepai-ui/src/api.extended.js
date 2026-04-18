// src/api.extended.js - Enhanced API functions for Exam & Study features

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

// ===== EXAM PLANS =====

export async function createExamPlan({ userId, semester, subjects, examDates, dailyStudyHours }) {
  const supabase = requireSupabase();

  const { data, error } = await supabase
    .from('exam_plans')
    .insert({
      user_id: userId,
      semester,
      subjects,
      exam_dates: examDates,
      daily_study_hours: dailyStudyHours,
      status: 'active',
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function generateExamPlan({ userId, semester, subjects, examDates, dailyStudyHours }) {
  const supabase = requireSupabase();

  // Call Gemini function to generate plan
  let generatedPlan = null;
  try {
    const { data, error } = await supabase.functions.invoke('examplan-generate', {
      body: { semester, subjects, examDates, dailyStudyHours },
    });
    if (!error && data?.plan) {
      generatedPlan = data.plan;
    }
  } catch {
    generatedPlan = null;
  }

  // Fallback plan if generation fails
  const fallbackPlan = {
    daywise: [
      { day: 'Day 1-3', tasks: subjects.slice(0, 2).map(s => `${s}: Chapter 1-3 revision`) },
      { day: 'Day 4-7', tasks: subjects.slice(0, 2).map(s => `${s}: Chapter 4-6 revision`) },
    ],
    weeklyMilestones: [
      'Week 1: Cover 50% of syllabus',
      'Week 2: Cover 75% of syllabus',
      'Week 3: Full revision + mock tests',
    ],
    prioritySubjects: subjects,
  };

  const finalPlan = generatedPlan || fallbackPlan;

  const { data, error } = await supabase
    .from('exam_plans')
    .insert({
      user_id: userId,
      semester,
      subjects,
      exam_dates: examDates,
      daily_study_hours: dailyStudyHours,
      plan: finalPlan,
      priority_subjects: subjects,
      status: 'active',
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getLatestExamPlan(userId) {
  const supabase = requireSupabase();

  const { data, error } = await supabase
    .from('exam_plans')
    .select('*')
    .eq('user_id', userId)
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data ? { ...data, plan: safeJsonParse(data.plan, {}) } : null;
}

// ===== EXAM NOTES =====

export async function createExamNote({ userId, subject, originalText, summary, keyPoints, formulas, likelyQuestions }) {
  const supabase = requireSupabase();

  const { data, error } = await supabase
    .from('exam_notes')
    .insert({
      user_id: userId,
      subject,
      original_text: originalText,
      summary,
      key_points: keyPoints,
      formulas,
      likely_questions: likelyQuestions,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function summarizeNotes({ userId, subject, text }) {
  const supabase = requireSupabase();

  // Call Gemini function to summarize
  let summary = null;
  let keyPoints = [];
  let formulas = [];
  let likelyQuestions = [];

  try {
    const { data, error } = await supabase.functions.invoke('notes-summarize', {
      body: { text, subject },
    });

    if (!error && data) {
      summary = data.summary;
      keyPoints = data.keyPoints || [];
      formulas = data.formulas || [];
      likelyQuestions = data.likelyQuestions || [];
    }
  } catch {
    // Use fallback
  }

  // Fallback
  summary = summary || `Summary of ${subject}: Key concepts covered including fundamentals and applications.`;
  keyPoints = keyPoints.length > 0 ? keyPoints : ['Concept 1', 'Concept 2', 'Concept 3'];
  formulas = formulas.length > 0 ? formulas : [`${subject} Formula 1: X = Y + Z`];
  likelyQuestions = likelyQuestions.length > 0 ? likelyQuestions : [`Explain ${subject} basics`, `How to apply ${subject}?`];

  const responsePayload = {
    user_id: userId ?? null,
    subject,
    original_text: text,
    summary,
    key_points: keyPoints,
    formulas,
    likely_questions: likelyQuestions,
  };

  // If user session is not ready, still return generated content to the UI.
  if (!userId) {
    return responsePayload;
  }

  try {
    const { data: saved, error } = await supabase
      .from('exam_notes')
      .insert(responsePayload)
      .select()
      .single();

    if (error) throw error;
    return saved;
  } catch {
    // Persistence should not block AI output for the user.
    return responsePayload;
  }
}

export async function getExamNotesBySubject(userId, subject) {
  const supabase = requireSupabase();

  const { data, error } = await supabase
    .from('exam_notes')
    .select('*')
    .eq('user_id', userId)
    .eq('subject', subject)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

// ===== PREVIOUS YEAR QUESTIONS (PYQ) =====

export async function analyzePYQ({ userId, subject, year, file_content }) {
  const supabase = requireSupabase();

  // Call Gemini function to analyze PYQ
  let repeatedTopics = [];
  let importantUnits = [];
  let probabilityTopics = {};
  let priorityChapters = [];

  try {
    const { data, error } = await supabase.functions.invoke('pyq-analyze', {
      body: { subject, year, content: file_content },
    });

    if (!error && data) {
      repeatedTopics = data.repeatedTopics || [];
      importantUnits = data.importantUnits || [];
      probabilityTopics = data.probabilityTopics || {};
      priorityChapters = data.priorityChapters || [];
    }
  } catch {
    // Use fallback
  }

  // Fallback data
  repeatedTopics = repeatedTopics.length > 0 ? repeatedTopics : ['Topic 1', 'Topic 2', 'Topic 3'];
  importantUnits = importantUnits.length > 0 ? importantUnits : ['Unit A', 'Unit B'];
  probabilityTopics = Object.keys(probabilityTopics).length > 0 ? probabilityTopics : { 'Topic 1': 0.8, 'Topic 2': 0.6 };
  priorityChapters = priorityChapters.length > 0 ? priorityChapters : ['Chapter 1', 'Chapter 2'];

  const { data: saved, error } = await supabase
    .from('pyq_analyses')
    .insert({
      user_id: userId,
      subject,
      year,
      repeated_topics: repeatedTopics,
      important_units: importantUnits,
      probability_topics: probabilityTopics,
      priority_chapters: priorityChapters,
    })
    .select()
    .single();

  if (error) throw error;
  return saved;
}

export async function getPYQAnalyses(userId, subject = null) {
  const supabase = requireSupabase();

  let query = supabase
    .from('pyq_analyses')
    .select('*')
    .eq('user_id', userId);

  if (subject) {
    query = query.eq('subject', subject);
  }

  const { data, error } = await query.order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

// ===== SUBJECT WEAKNESS TRACKING =====

export async function updateSubjectWeakness({ userId, subject, weaknessLevel, topics, quizScore }) {
  const supabase = requireSupabase();

  // Get existing record or create new
  const { data: existing } = await supabase
    .from('subject_weakness')
    .select('*')
    .eq('user_id', userId)
    .eq('subject', subject)
    .maybeSingle();

  const quizScores = existing?.quiz_scores || {};
  const updatedScores = { ...quizScores, [new Date().toISOString().split('T')[0]]: quizScore };

  if (existing) {
    const { data, error } = await supabase
      .from('subject_weakness')
      .update({
        weakness_level: weaknessLevel,
        topics,
        quiz_scores: updatedScores,
        last_assessed: new Date().toISOString(),
      })
      .eq('id', existing.id)
      .select()
      .single();

    if (error) throw error;
    return data;
  } else {
    const { data, error } = await supabase
      .from('subject_weakness')
      .insert({
        user_id: userId,
        subject,
        weakness_level: weaknessLevel,
        topics,
        quiz_scores: updatedScores,
        last_assessed: new Date().toISOString(),
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  }
}

export async function getSubjectWeaknesses(userId) {
  const supabase = requireSupabase();

  const { data, error } = await supabase
    .from('subject_weakness')
    .select('*')
    .eq('user_id', userId)
    .order('last_assessed', { ascending: false });

  if (error) throw error;
  return data || [];
}

// ===== REVISION SESSIONS =====

export async function createRevisionSession({ userId, subject, sessionType, content, examDate }) {
  const supabase = requireSupabase();

  const { data, error } = await supabase
    .from('revision_sessions')
    .insert({
      user_id: userId,
      subject,
      session_type: sessionType,
      content,
      exam_date: examDate,
      completed: false,
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function generateRevisionContent({ subject, sessionType, context }) {
  const supabase = requireSupabase();

  // Call Gemini function to generate revision content
  let content = null;
  try {
    const { data, error } = await supabase.functions.invoke('revision-generate', {
      body: { subject, sessionType, context },
    });

    if (!error && data?.content) {
      content = data.content;
    }
  } catch {
    content = null;
  }

  // Fallback content
  const fallbackContent = {
    quick_notes: `Quick Notes for ${subject}:\n1. Key concept 1\n2. Key concept 2\n3. Key concept 3`,
    formulas: [`Formula 1: X = Y`, `Formula 2: Z = A + B`],
    top_questions: [`Q1: ${subject} question?`, `Q2: Another ${subject} question?`],
    memory_revision: `Mnemonics and memory tips for quick recall of ${subject} concepts`,
  };

  return content || fallbackContent[sessionType] || 'Revision content';
}

export async function getRevisionSessions(userId, subject = null, examDate = null) {
  const supabase = requireSupabase();

  let query = supabase
    .from('revision_sessions')
    .select('*')
    .eq('user_id', userId);

  if (subject) {
    query = query.eq('subject', subject);
  }

  if (examDate) {
    query = query.eq('exam_date', examDate);
  }

  const { data, error } = await query.order('created_at', { ascending: false });

  if (error) throw error;
  return data || [];
}

// ===== STUDY PROGRESS =====

export async function initializeStudyProgress({ userId, mode }) {
  const supabase = requireSupabase();

  const { data, error } = await supabase
    .from('study_progress')
    .insert({
      user_id: userId,
      mode,
      daily_streak: 1,
      total_hours_studied: 0,
      topics_completed: [],
      weak_topics: [],
      overall_progress_score: 0,
      last_activity: new Date().toISOString(),
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateStudyProgress({ userId, mode, topicsCompleted, weakTopics, progressScore }) {
  const supabase = requireSupabase();

  const { data, error } = await supabase
    .from('study_progress')
    .update({
      topics_completed: topicsCompleted,
      weak_topics: weakTopics,
      overall_progress_score: progressScore,
      last_activity: new Date().toISOString(),
    })
    .eq('user_id', userId)
    .eq('mode', mode)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getStudyProgress(userId, mode) {
  const supabase = requireSupabase();

  const { data, error } = await supabase
    .from('study_progress')
    .select('*')
    .eq('user_id', userId)
    .eq('mode', mode)
    .maybeSingle();

  if (error) throw error;
  return data;
}

// ===== AI USAGE TRACKING =====

export async function initializeAIUsage(userId) {
  const supabase = requireSupabase();

  const { data, error } = await supabase
    .from('ai_usage')
    .insert({
      user_id: userId,
      tokens_used: 0,
      daily_tokens_limit: 10000,
      cached_outputs: 0,
      reset_date: new Date().toISOString().split('T')[0],
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function trackAIUsage(userId, tokensUsed) {
  const supabase = requireSupabase();

  const { data: existing, error: getError } = await supabase
    .from('ai_usage')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (getError) throw getError;

  const today = new Date().toISOString().split('T')[0];
  const shouldReset = !existing?.reset_date || existing.reset_date !== today;

  const newTokensUsed = shouldReset ? tokensUsed : (existing?.tokens_used || 0) + tokensUsed;

  if (existing) {
    const { data, error } = await supabase
      .from('ai_usage')
      .update({
        tokens_used: newTokensUsed,
        reset_date: shouldReset ? today : existing.reset_date,
      })
      .eq('user_id', userId)
      .select()
      .single();

    if (error) throw error;
    return data;
  } else {
    return await initializeAIUsage(userId);
  }
}

export async function getAIUsage(userId) {
  const supabase = requireSupabase();

  const { data, error } = await supabase
    .from('ai_usage')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}
