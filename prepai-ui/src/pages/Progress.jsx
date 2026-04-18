import { LineChart, Zap, TrendingUp, Trophy } from 'lucide-react';

export default function Progress() {
  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div>
        <h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>Your Progress Over Time</h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>
          Track your study streaks, resume performance, and readiness score.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px' }}>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h3 style={{ fontWeight: '600' }}>Study Streak</h3>
            <Zap color="#fbbf24" size={24} />
          </div>
          <p style={{ fontSize: '36px', fontWeight: 'bold', color: 'var(--text-primary)' }}>12 <span style={{ fontSize: '18px', color: 'var(--text-secondary)', fontWeight: 'normal' }}>days</span></p>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>You're on fire! Keep it up.</p>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h3 style={{ fontWeight: '600' }}>Overall Readiness</h3>
            <LineChart color="#10b981" size={24} />
          </div>
          <p style={{ fontSize: '36px', fontWeight: 'bold', color: 'var(--text-primary)' }}>78%</p>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>+5% from last week</p>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h3 style={{ fontWeight: '600' }}>Topics Conquered</h3>
            <Trophy color="#8b5cf6" size={24} />
          </div>
          <p style={{ fontSize: '36px', fontWeight: 'bold', color: 'var(--text-primary)' }}>24</p>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Next milestone: 30 topics</p>
        </div>
      </div>

      <div className="card" style={{ padding: '32px', textAlign: 'center', color: 'var(--text-secondary)' }}>
        <TrendingUp size={48} style={{ margin: '0 auto 16px', opacity: 0.5 }} />
        <h3 style={{ fontSize: '18px', fontWeight: '600', color: 'var(--text-primary)', marginBottom: '8px' }}>Detailed Charts Area</h3>
        <p>This section will display interactive line and bar charts tracking mock interview scores and resume trends historically.</p>
      </div>
    </div>
  );
}
