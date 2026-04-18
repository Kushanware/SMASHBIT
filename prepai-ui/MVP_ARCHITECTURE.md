#  PrepAI MVP - Complete Architecture Guide

## 🎯 Vision
PrepAI is an **AI-powered companion for students** that covers their entire academic lifecycle:
- **Placement Mode**: Resume analysis, mock interviews, DSA practice, study plans
- **Exam Mode**: Semester exam planning, notes summarization, PYQ analysis, revision schedules
- **Hybrid Mode**: Both modes integrated into one unified dashboard

---

## 📊 Database Schema

### Core Tables (Updated)

#### `profiles`
```sql
- id (UUID, PK)
- email, full_name
- year, branch
- goal_type (placement|exam|both)  -- NEW
- days_left, weak_areas
- target_company, target_subjects
- goal
- onboarding_completed
```

#### `exam_plans` (NEW)
```sql
- id, user_id
- semester, subjects[]
- exam_dates (JSON)
- daily_study_hours
- plan (day-wise timetable)
- priority_subjects[]
- status
```

#### `exam_notes` (NEW)
```sql
- id, user_id, subject
- original_text, summary
- key_points[], formulas[]
- likely_questions[]
- created_at
```

#### `pyq_analyses` (NEW)
```sql
- id, user_id, subject, year
- repeated_topics[], important_units[]
- probability_topics (JSON)
- priority_chapters[]
```

#### `subject_weakness` (NEW)
```sql
- id, user_id, subject
- weakness_level (weak|medium|strong)
- quiz_scores, test_results
- last_assessed
```

#### `revision_sessions` (NEW)
```sql
- id, user_id, subject
- session_type (quick_notes|formulas|top_questions|memory_revision)
- content, exam_date, completed
```

#### `study_progress` (NEW)
```sql
- id, user_id
- mode (placement|exam|both)
- daily_streak, total_hours_studied
- topics_completed[], weak_topics[]
- overall_progress_score
```

#### `ai_usage` (NEW)
```sql
- id, user_id
- tokens_used, daily_tokens_limit
- cached_outputs
- reset_date
```

---

## 🛠 API Layer (`src/api.extended.js`)

### Exam Planning
```javascript
createExamPlan()          // Create new exam plan
generateExamPlan()        // AI generates day-wise schedule (Gemini)
getLatestExamPlan()       // Fetch active plan
```

### Notes Management
```javascript
summarizeNotes()          // Summarize + extract Q&A
createExamNote()
getExamNotesBySubject()
```

### PYQ Analysis
```javascript
analyzePYQ()              // Extract patterns from past papers
getPYQAnalyses()
```

### Weakness Tracking
```javascript
updateSubjectWeakness()   // Track performance in subjects
getSubjectWeaknesses()
```

### Revision Sessions
```javascript
createRevisionSession()
generateRevisionContent() // Quick notes for 1-day before
getRevisionSessions()
```

### Progress Management
```javascript
initializeStudyProgress()
updateStudyProgress()
getStudyProgress()
```

### AI Cost Control
```javascript
initializeAIUsage()
trackAIUsage()           // Monitor token usage
getAIUsage()
```

---

## 📱 Page Structure

### Landing Page (`/`)
- Hero section with features
- How it works timeline
- Benefits showcase
- CTA buttons
- Navigation to Auth/Login

### Auth Page (`/auth`)
- Google OAuth login
- Email signup/login
- Forgot password link
- Redirect to Onboarding on first signup

### Onboarding Page (`/onboarding`)
**CRITICAL: Sets the user's goals**
```
Step 1: Personal Info
  - Name, Year, Branch

Step 2: Goal Selection
  - Placement Mode
  - Exam Mode  <-- NEW
  - Both Mode  <-- NEW, RECOMMENDED

Step 3: Profile Details
  - Days left to goal
  - Weekly hours available
  - Weak topics
  - Target company / subjects

Result: Creates initial study_progress record
```

### Dashboard (`/dashboard`)
**Unified command center showing:**
```
Today's Tasks Widget:
  - If Placement Mode: "2 HR Questions, DSA: Arrays"
  - If Exam Mode: "DBMS Unit 3 Revision, 30min quiz"
  - If Both: Merge both queues

Progress Score: 
  - Overall achievement %
  - Streak days

Quick Stats:
  - Resume readiness (if placement)
  - Exam coverage % (if exam)
  - Weak topics

Actions:
  - Start today's task
  - Generate study plan
  - Take mock interview
  - ...more
```

### Study Plan Page (`/study-plan`)
**Placement or Exam mode specific**
```
Placement:
  - Input: Goal, Days left, Daily hours
  - Output: Week-wise plan with topics

Exam Mode:
  - Already covered by Exam Planner
```

### Exam Planner Page (`/exam-plan`) ⭐ NEW
**3-step exam planning:**
```
Step 1: Basics
  - Select semester
  - Daily study hours

Step 2: Add Subjects
  - Subject names
  - Exam dates per subject

Step 3: Generated Plan
  - Day-wise revision schedule
  - Weekly milestones
  - Priority subjects
  - Export as PDF
```

### Resume Analyzer (`/resume`)
```
- Upload PDF
- Parse with Gemini
- Get ATS score (1-100)
- Missing skills
- Bullet point rewrites
- Save results
```

### Mock Interview (`/interview`)
```
Modes:
  - HR Interview
  - Technical Interview
  - Role-based

Features:
  - AI asks questions
  - User answers (voice/text)
  - Real-time feedback
  - Score & analysis
```

### Notes Summarizer (`/notes`) ⭐ UNIFIED
```
Input: Any subject notes

Output:
  - Concise summary
  - Key points
  - Important formulas
  - Likely exam/interview questions

Export: TXT download
```

### Profile Page (`/profile`)
```
Display & Edit:
  - Name, Email
  - Year, Branch
  - Goal mode (placement|exam|both)
  - Target company / subjects
  - Weak areas
  - Theme preference
  - Logout
```

---

## 🧭 Navigation Bar (Post-Auth)

```
Home | Placement | Exams | Resume | Interview | Notes | Progress | Profile
```

**Conditional Items:**
- Show "Placement" only if goal_type = placement or both
- Show "Exams" only if goal_type = exam or both
- "Progress" shows both placement + exam stats

---

## 🎬 User Flows

### New User (Placement Focus)
```
1. Landing → "Start Free"
2. Auth → Sign up with Google/Email
3. Onboarding → Select "Placement Preparation"
4. Dashboard → Today's tasks
5. Actions → Upload resume, take mock interview, start DSA
```

### New User (Exam Focus) ⭐ NEW
```
1. Landing → "Start Free"
2. Auth → Sign up
3. Onboarding → Select "Exam Preparation"
4. Dashboard → Displays exam tasks only
5. Actions → Create exam plan, summarize notes, analyze PYQs
```

### New User (Both Modes) ⭐ RECOMMENDED
```
1. Landing → "Start Free"
2. Auth → Sign up
3. Onboarding → Select "Both (Placement + Exams)"
4. Dashboard → Unified Today's Tasks
   - Placement: "2 HR interview questions"
   - Exams: "DBMS revision unit 3"
5. Flexibility → Can switch focus anytime
```

---

## 🔐 Route Protection

```jsx
<ProtectedRoute 
  isAuthenticated={isAuthenticated}
  onboardingComplete={onboardingComplete}
>
  <Dashboard />
</ProtectedRoute>
```

**Logic:**
- No auth → Redirect to `/auth`
- Auth but not onboarded → Redirect to `/onboarding`
- Both complete → Access all pages

---

## 💾 State Management

### App-level State
```javascript
- user (from Auth)
- profile (from DB)
- authReady (initial load)
- isDarkMode
```

### Page-level State
```javascript
- Each page manages its own form state
- useEffect hooks for data fetching
- Error/loading states
```

### Global Constants
```javascript
// src/constants/index.js

BRANCHES = [...]
YEARS = [...]
GOAL_MODES = { PLACEMENT, EXAM, BOTH }
INTERVIEW_TYPES = { HR, TECHNICAL, ROLE_BASED }
WEAK_TOPICS_OPTIONS = [...]
NAVIGATION_ITEMS = [...]
```

---

## 🎨 Styling System

### CSS Files
```
src/styles/
  ├── Landing.css       (Hero, features, CTA)
  ├── shared.css        (Utilities, variables, animations)
  ├── forms.css         (Form elements, steps, alerts)
  ├── dashboard.css     (Dashboard widgets)
  └── index.css         (Global + theme variables)
```

### Theme Variables
```css
:root {
  --primary: #0066cc;
  --success: #27ae60;
  --danger: #e74c3c;
  --text-dark: #222;
  --border-light: #e0e0e0;
}

[data-theme='dark'] {
  --bg-main: #18192b;
  --text-dark: #e0e0e0;
  /* ... */
}
```

---

## 🤖 AI Integration (Gemini via Supabase Edge Functions)

### Functions to Deploy
```
supabase/functions/
  ├── resume-analyze/        (Analyze resume, suggest improvements)
  ├── interview-start/       (Generate first question)
  ├── interview-reply/       (Generate follow-up questions)
  ├── studyplan-generate/    (Create placement roadmap)
  ├── examplan-generate/     (Create exam schedule) ⭐ NEW
  ├── notes-summarize/       (Summarize + extract) ⭐ NEW
  ├── pyq-analyze/           (Extract patterns) ⭐ NEW
  └── revision-generate/     (Quick revision notes) ⭐ NEW
```

### Cost Control
```javascript
// Before each AI call
const usage = await getAIUsage(userId);
if (usage.tokens_used > usage.daily_tokens_limit) {
  throw new Error('Daily limit reached. Try tomorrow');
}

// After each call
await trackAIUsage(userId, tokensUsed);
```

---

## 📊 Dashboard Data

### Sample Today's Tasks
```json
{
  "mode": "both",
  "tasks": [
    {
      "type": "placement",
      "title": "HR Interview Question 2/5",
      "time": "15min",
      "priority": "high"
    },
    {
      "type": "exam",
      "title": "DBMS Unit 3 Revision",
      "time": "45min",
      "priority": "medium"
    },
    {
      "type": "placement",
      "title": "DSA: Array questions",
      "time": "30min",
      "priority": "medium"
    }
  ],
  "stats": {
    "today_hours": "1.5h",
    "week_hours": "8.5h",
    "streak_days": 7,
    "overall_progress": 62
  }
}
```

---

## ✅ Checklist for MVP Launch

- [ ] Deploy exam_schema.sql to Supabase
- [ ] Connect React Router (use App.new.jsx)
- [ ] Test all protected routes
- [ ] Complete Onboarding page (mode selection)
- [ ] Complete Dashboard with data
- [ ] Deploy Gemini edge functions
- [ ] Test end-to-end flows (placement + exam)
- [ ] Add navigation bar component
- [ ] Test dark mode toggle
- [ ] Create mock data generators for testing

---

## 🚀 Future Enhancements

- Leaderboard (placement + exam)
- Referral system
- Gamification (badges, achievements)
- Community forum
- Live sessions with mentors
- Mobile app version
- Notification system
- Email reminders

---

## 📚 File Structure Recap

```
src/
├── constants/
│   └── index.js                (All constants)
├── pages/
│   ├── Landing.jsx
│   ├── Auth.jsx
│   ├── Onboarding.jsx         ⭐ UPDATE
│   ├── Dashboard.jsx          ⭐ UPDATE
│   ├── StudyPlan.jsx
│   ├── ExamPlan.jsx           ✅ NEW
│   ├── ResumeAnalyzer.jsx
│   ├── MockInterview.jsx
│   ├── Notes.jsx              ✅ UPDATED
│   ├── Profile.jsx
│   └── DSA.jsx
├── components/
│   ├── Header.jsx
│   ├── Sidebar.jsx
│   └── ... more
├── styles/
│   ├── Landing.css            ✅ NEW
│   ├── forms.css              ✅ NEW
│   ├── shared.css             ✅ NEW
│   └── index.css
├── api.js                      (Auth + Placement)
├── api.extended.js            ✅ NEW (Exam + Analytics)
├── App.jsx                     (Current - Tab based)
├── App.new.jsx                ✅ NEW (Router based)
└── supabaseClient.js
```

---

## 📖 How to Use This Guide

1. **For Backend**: Use Database Schema + API functions
2. **For Frontend**: Use Page Structure + Navigation
3. **For Deployment**: Follow Checklist
4. **For Cost Control**: Monitor AI usage tracking

---

**Last Updated**: April 18, 2026  
**Version**: MVP 1.0  
**Status**: Ready for Implementation ✅

