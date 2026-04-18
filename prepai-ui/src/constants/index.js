// src/constants/index.js

export const BRANCHES = [
  'Computer Science',
  'Information Technology',
  'Electronics',
  'Mechanical',
  'Electrical',
  'Civil',
  'Chemical',
  'Biotechnology',
  'Aerospace',
];

export const YEARS = ['First', 'Second', 'Third', 'Fourth'];

export const GOAL_MODES = {
  PLACEMENT: 'placement',
  EXAM: 'exam',
  BOTH: 'both',
};

export const GOAL_MODE_LABELS = {
  placement: 'Placement Preparation',
  exam: 'Exam Preparation',
  both: 'Both (Placement + Exams)',
};

export const WEAK_TOPICS_OPTIONS = [
  'Data Structures',
  'Algorithms',
  'DBMS',
  'OS',
  'Networking',
  'System Design',
  'Web Development',
  'Mobile Development',
  'Cloud Computing',
  'Machine Learning',
];

export const INTERVIEW_TYPES = {
  HR: 'hr',
  TECHNICAL: 'technical',
  ROLE_BASED: 'role_based',
};

export const INTERVIEW_LABELS = {
  hr: 'HR Interview',
  technical: 'Technical Interview',
  role_based: 'Role-Based Interview',
};

export const PAGE_TITLES = {
  landing: 'PrepAI - AI Mentor for Placements & Exams',
  auth: 'Sign In / Sign Up',
  onboarding: 'Get Started with PrepAI',
  dashboard: 'Dashboard',
  studyPlan: 'Study Plan Generator',
  resume: 'Resume Analyzer',
  interview: 'Mock Interview',
  notes: 'Notes Summarizer',
  examPlan: 'Exam Planner',
  profile: 'Profile Settings',
};

export const NAVIGATION_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: 'grid' },
  { id: 'placement', label: 'Placement', icon: 'briefcase' },
  { id: 'exams', label: 'Exams', icon: 'book' },
  { id: 'resume', label: 'Resume', icon: 'file-text' },
  { id: 'interview', label: 'Interview', icon: 'mic' },
  { id: 'notes', label: 'Notes', icon: 'sticky-note' },
  { id: 'progress', label: 'Progress', icon: 'trending-up' },
  { id: 'profile', label: 'Profile', icon: 'user' },
];

export const WEAKNESS_LEVELS = {
  WEAK: 'weak',
  MEDIUM: 'medium',
  STRONG: 'strong',
};

export const REVISION_SESSION_TYPES = {
  QUICK_NOTES: 'quick_notes',
  FORMULAS: 'formulas',
  TOP_QUESTIONS: 'top_questions',
  MEMORY_REVISION: 'memory_revision',
};

export const API_BASE_URL = import.meta.env.VITE_SUPABASE_URL || '';

export const MOCK_INTERVIEW_QUESTIONS = {
  hr: [
    'Tell me about yourself.',
    'Why are you interested in this role?',
    'What are your strengths and weaknesses?',
    'Tell me about a time you handled conflict.',
    'Where do you see yourself in 5 years?',
  ],
  technical: [
    'Explain your approach to system design.',
    'What is your experience with databases?',
    'How would you optimize this algorithm?',
    'Describe your experience with cloud platforms.',
    'How do you handle debugging complex issues?',
  ],
};
