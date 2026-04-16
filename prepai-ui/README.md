# PrepAI UI (Supabase)

PrepAI is a placement preparation app with:

- Authentication (Email/Password + Google OAuth)
- Resume Analyzer
- Mock Interview chat
- Study Plan Generator
- Profile + progress data storage

All core data handling in this frontend is integrated with Supabase Auth + Postgres.

## 1. Install

```bash
npm install
```

## 2. Configure environment

Copy `.env.example` to `.env` and fill in your project keys:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

If you are using Supabase Edge Functions for Gemini, set these as function secrets in Supabase, not in the React app:

```env
GEMINI_API_KEY=YOUR_GOOGLE_GEMINI_API_KEY
GEMINI_MODEL=gemini-1.5-flash
```

## 3. Create database tables and policies

Run the SQL from [supabase/schema.sql](supabase/schema.sql) in Supabase SQL Editor.

This creates:

- `profiles`
- `resume_analyses`
- `interview_sessions`
- `interview_messages`
- `study_plans`

It also enables RLS policies so users can only access their own data.

## 4. Enable providers

In Supabase Dashboard:

- Auth -> Providers -> Email (enable)
- Auth -> Providers -> Google (enable) and set redirect URL to your app origin

For local dev use:

- `http://localhost:5173`

## 5. Run

```bash
npm run dev
```

## Optional Edge Functions

The app attempts to call these optional Supabase Edge Functions for AI responses:

- `resume-analyze`
- `interview-start`
- `interview-reply`
- `studyplan-generate`

If these are not deployed, the app falls back to demo AI responses while still saving user data to Supabase.

For Gemini setup, store the API key and model in the Edge Function environment. A common default is `gemini-1.5-flash`, but you can change `GEMINI_MODEL` without touching the frontend.

### Deploy Edge Functions

After setting your Supabase project locally, deploy the functions from the `prepai-ui` folder:

```bash
supabase functions deploy resume-analyze
supabase functions deploy interview-start
supabase functions deploy interview-reply
supabase functions deploy studyplan-generate
```

Then add these secrets in Supabase for the Edge Function runtime:

- `GEMINI_API_KEY`
- `GEMINI_MODEL`

Use `gemini-1.5-flash` for the model if you want a faster and cheaper default.
