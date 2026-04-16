import { ArrowRight, FileText, MessageSquare, CalendarDays, Trophy } from 'lucide-react';

const features = [
  {
    title: 'Resume Analyzer',
    desc: 'Upload your resume and get ATS score, missing skills, and direct improvements.',
    icon: FileText,
  },
  {
    title: 'Mock Interviews',
    desc: 'Practice HR, technical, and role-based interviews with AI follow-up feedback.',
    icon: MessageSquare,
  },
  {
    title: 'Study Plan Generator',
    desc: 'Get a personalized placement roadmap based on your goal, time left, and level.',
    icon: CalendarDays,
  },
];

const steps = [
  'Create your account and define your target role.',
  'Analyze your resume and identify weak areas.',
  'Practice interviews and follow your daily roadmap.',
  'Track progress in dashboard stats and streaks.',
];

export default function Landing({ onStart }) {
  return (
    <div className="landing-page fade-in">
      <section className="landing-hero">
        <div className="landing-badge">
          <Trophy size={16} />
          Ready for placements
        </div>
        <h1>PrepAI: Your all-in-one placement preparation platform</h1>
        <p>
          Improve your resume, practice interviews, and follow a personalized study roadmap in one place.
        </p>
        <button className="btn btn-primary" onClick={onStart}>
          Start Free
          <ArrowRight size={16} />
        </button>
      </section>

      <section>
        <h2 className="section-title">What PrepAI does</h2>
        <div className="landing-feature-grid">
          {features.map((feature) => {
            const Icon = feature.icon;
            return (
              <article key={feature.title} className="card landing-card">
                <div className="landing-icon-wrap">
                  <Icon size={20} />
                </div>
                <h3>{feature.title}</h3>
                <p>{feature.desc}</p>
              </article>
            );
          })}
        </div>
      </section>

      <section>
        <h2 className="section-title">How it works</h2>
        <div className="card landing-flow-card">
          {steps.map((step, index) => (
            <div key={step} className="landing-flow-item">
              <span>{index + 1}</span>
              <p>{step}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
