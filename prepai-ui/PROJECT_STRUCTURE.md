# PrepAI Project Structure Reference

## Complete Folder Organization

```
prepai-ui/
├── 📄 package.json                 (✅ updated with react-router-dom)
├── 📄 vite.config.js
├── 📄 index.html
├── 📄 eslint.config.js
├── 📄 README.md
│
├── 📄 MVP_ARCHITECTURE.md          (✅ NEW - Complete reference)
├── 📄 QUICK_START.md               (✅ NEW - Step-by-step setup)
│
├── 📁 public/
│   └── favicon files
│
├── 📁 supabase/
│   ├── 📄 schema.sql               (Original - profiles, resume, interview, study_plans)
│   ├── 📄 exam_schema.sql          (✅ NEW - exam tables)
│   │
│   ├── 📁 migrations/
│   │   └── 20260415000100_init.sql
│   │
│   └── 📁 functions/
│       ├── 📁 _shared/
│       │   ├── cache.ts
│       │   └── gemini.ts
│       │
│       ├── 📁 resume-analyze/
│       │   └── index.ts
│       │
│       ├── 📁 interview-start/
│       │   └── index.ts
│       │
│       ├── 📁 interview-reply/
│       │   └── index.ts
│       │
│       ├── 📁 studyplan-generate/
│       │   └── index.ts
│       │
│       ├── 📁 examplan-generate/      (⭐ NEW - Exam scheduling)
│       │   └── index.ts
│       │
│       ├── 📁 notes-summarize/        (⭐ NEW - Notes + Q&A)
│       │   └── index.ts
│       │
│       ├── 📁 pyq-analyze/            (⭐ NEW - Past papers)
│       │   └── index.ts
│       │
│       └── 📁 revision-generate/      (⭐ NEW - Quick revision)
│           └── index.ts
│
└── 📁 src/
    ├── 📄 main.jsx
    ├── 📄 App.jsx                  (⚠️ Use old version for now)
    ├── 📄 App.new.jsx              (✅ NEW - Router-based - ready to use)
    ├── 📄 App.css
    ├── 📄 index.css
    ├── 📄 api.js                   (Original - Auth, Resume, Interview, Study Plans)
    ├── 📄 api.extended.js          (✅ NEW - Exam features + Analytics)
    ├── 📄 supabaseClient.js
    │
    ├── 📁 constants/
    │   └── 📄 index.js             (✅ NEW - All app constants)
    │
    ├── 📁 styles/                  (✅ NEW - Centralized styles)
    │   ├── 📄 Landing.css          (✅ Hero + features)
    │   ├── 📄 shared.css           (✅ Utilities + animations)
    │   ├── 📄 forms.css            (✅ Form components + patterns)
    │   └── 📄 dashboard.css        (⚠️ TODO - Dashboard styles)
    │
    ├── 📁 components/
    │   ├── 📄 Header.jsx           (Existing)
    │   ├── 📄 Sidebar.jsx          (Existing)
    │   └── 📄 MainNav.jsx          (⭐ TODO - New nav component)
    │
    └── 📁 pages/
        ├── 📄 Landing.jsx          (✅ Has it - nice hero)
        ├── 📄 Auth.jsx             (Existing - may need small updates)
        ├── 📄 Onboarding.jsx       (Existing - UPDATE needed for mode)
        ├── 📄 Dashboard.jsx        (Existing - UPDATE needed)
        ├── 📄 StudyPlan.jsx        (Existing - Placement focused)
        ├── 📄 ResumeAnalyzer.jsx   (Existing)
        ├── 📄 MockInterview.jsx    (Existing)
        ├── 📄 Notes.jsx            (✅ UPDATED - Q&A extraction)
        ├── 📄 ExamPlan.jsx         (✅ NEW - 3-step exam planner)
        ├── 📄 Profile.jsx          (Existing)
        └── 📄 DSA.jsx             (Existing)

```

## Status Legend

- ✅ NEW - Fully created and ready
- ⚠️ UPDATE - Existing file, needs changes
- ⭐ TODO - Still needs to be created
- Existing - File already present, working as-is

---

## File Dependencies

### Frontend Dependencies Created Today

```
constants/index.js
  ├→ shared.css
  ├→ forms.css
  └→ Dashboard, Onboarding, all pages
  
api.extended.js
  └→ Exam pages, Dashboard, Onboarding
  
styles/
  ├→ Landing.css
  ├→ forms.css
  ├→ shared.css
  └→ dashboard.css

Pages:
  Landing.jsx → Landing.css
  ExamPlan.jsx → forms.css
  Notes.jsx → forms.css
  Dashboard.jsx → dashboard.css
```

### Backend Dependencies

```
exam_schema.sql
  ├→ exam_plans
  ├→ exam_notes
  ├→ pyq_analyses
  ├→ subject_weakness
  ├→ revision_sessions
  ├→ study_progress
  └→ ai_usage

Supabase Functions:
  ├→ examplan-generate (uses Gemini)
  ├→ notes-summarize (uses Gemini)
  ├→ pyq-analyze (uses Gemini)
  └→ revision-generate (uses Gemini)
```

---

## Data Flow Diagram

```
User Signup
    ↓
Landing.jsx → Auth.jsx
    ↓
Onboarding.jsx (SELECT MODE: placement|exam|both)
    ↓
    ├── Saves to profiles.goal_type
    ├── Creates study_progress record
    └── Initializes ai_usage tracking
    ↓
Dashboard.jsx (Unified command center)
    ↓
    ├─ If placement: StudyPlan, Resume, Interview, DSA
    ├─ If exam: ExamPlan, Notes, PYQ Analysis
    └─ If both: Everything
    ↓
Profile.jsx (Edit settings, logout)
```

---

## Current Implementation Status

### ✅ Completed (14/20 items)

1. React Router setup (App.new.jsx)
2. Database schema (exam_schema.sql)
3. API functions (api.extended.js)
4. Constants (constants/index.js)
5. Landing page (Landing.jsx + Landing.css)
6. Forms CSS (forms.css)
7. Shared CSS (shared.css)
8. Exam Planner page (ExamPlan.jsx)
9. Notes Summarizer (Notes.jsx updated)
10. Form step indicators
11. Alert components
12. Button styles
13. Mode selector UI pattern
14. Protection for authenticated routes

### ⚠️ In Progress / Updates Needed (4/20 items)

1. Dashboard - Update with stats & quick actions
2. Onboarding - Add mode selection UI
3. Navigation - Create MainNav component
4. Dashboard CSS - Create dashboard.css

### 📋 Not Yet Started (2/20 items)

1. Edge functions deployment (examplan-generate, notes-summarize, etc.)
2. Further testing & bug fixes

---

## Environment Setup

### Required Packages (Already Installed)

```json
{
  "dependencies": {
    "react": "^19.2.4",
    "react-dom": "^19.2.4",
    "react-router-dom": "^6.x.x",  // NEWLY ADDED
    "@supabase/supabase-js": "^2.103.0",
    "lucide-react": "^1.7.0",
    "pdfjs-dist": "^4.10.38"
  },
  "devDependencies": {
    "vite": "^8.0.1",
    "@vitejs/plugin-react": "^6.0.1",
    "eslint": "^9.39.4"
  }
}
```

### Environment Variables Needed

```
.env.local (Create if doesn't exist)

VITE_SUPABASE_URL=your_supabase_url
VITE_SUPABASE_KEY=your_supabase_key
VITE_GOOGLE_CLIENT_ID=your_google_oauth_id  (if using Google login)
```

---

## Component Hierarchy

```
App.jsx (Router Provider)
├── Routes
│   ├── Landing (public)
│   ├── Auth (public)
│   ├── Onboarding (protected)
│   └── MainLayout (protected)
│       ├── MainNav
│       ├── Header
│       └── Pages
│           ├── Dashboard
│           ├── StudyPlan
│           ├── ExamPlan
│           ├── Resume
│           ├── Interview
│           ├── Notes
│           └── Profile
```

---

## CSS Class Naming Convention

```
.page-container          Main container for all pages
.page-header             Header with title
.page-content            Main content area
.card                   Card component
.card-title             Title within card
.btn, .btn-primary      Button styles
.form-group             Form group wrapper
.alert, .alert-xxx      Alert boxes
.badge, .badge-xxx      Badge styles
.grid, .grid-2          Grid layouts
.flex, .flex-between    Flex utilities
.mb-xx, .mt-xx          Margin utilities
.spin                   Loading spinner animation
```

---

## How to Test Each Feature

### Test Landing Page
```
1. Go to http://localhost:5173
2. See hero section with CTA buttons
3. Scroll through features
4. Click "Start Free" → should go to /auth
```

### Test Authentication Flow
```
1. Click "Start Free" or "Get Started"
2. Should see login/signup form
3. Sign up with email
4. Should redirect to /onboarding
```

### Test Onboarding (After Mode Selection Added)
```
1. Fill personal info
2. SELECT MODE: Placement, Exam, or Both
3. Fill details
4. Submit
5. Should create study_progress record
6. Should redirect to /dashboard
```

### Test Dashboard
```
1. Should show today's tasks filtered by mode
2. Should show stats (streak, progress, etc)
3. Quick action buttons should navigate
4. Dark mode toggle should work
```

### Test Exam Planner
```
1. Go to /exam-plan
2. Step 1: Select semester & hours
3. Step 2: Add subjects & exam dates
4. Step 3: See generated day-wise plan
5. Download PDF should work
```

### Test Notes Summarizer
```
1. Go to /notes
2. Paste sample notes or upload file
3. Enter subject
4. Click summarize
5. Should show: summary, key points, formulas, questions
6. Copy & download should work
```

---

## Performance Considerations

### Database Queries
- Use indexes on frequently queried columns
- Batch write operations where possible
- Cache user profile after first load

### API Calls
- Implement request deduplication
- Show loading states for long operations
- Graceful fallbacks if AI APIs fail

### Frontend
- Code split pages with React Router
- Lazy load heavy components
- Debounce form inputs
- Memoize expensive calculations

---

## Security Checklist

- [ ] Supabase RLS policies enforced
- [ ] Auth tokens stored securely
- [ ] No sensitive data in localStorage (except auth)
- [ ] API calls validated on backend
- [ ] CORS properly configured
- [ ] Rate limiting on edge functions
- [ ] Input validation on all forms

---

## Git Ignore

```
.env.local
node_modules/
dist/
.DS_Store
*.pem
.supabase/
```

---

## Deployment Checklist

### Before Deploy
- [ ] All .new files have been moved to main
- [ ] Environment variables set
- [ ] Supabase functions deployed
- [ ] Database migrations run
- [ ] npm run build succeeds
- [ ] No console errors
- [ ] Mobile responsive tested

### Deploy Commands
```bash
# Build
npm run build

# Preview build locally
npm run preview

# Deploy to hosting (e.g., Vercel)
# Usually automatic via git push
```

---

This structure is designed for:
- **Scalability**: Easy to add more pages
- **Maintainability**: Clear organization
- **Performance**: Proper code splitting
- **Accessibility**: Semantic HTML ready

The MVP is now structured as a production-grade application! 🚀

