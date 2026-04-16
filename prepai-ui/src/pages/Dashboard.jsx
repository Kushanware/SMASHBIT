import { useEffect, useState } from 'react';
import { ArrowRight, Target, FileCheck2, Flame } from 'lucide-react';
import { getUserStats } from '../api';

export default function Dashboard({ user, profile, userId, setActiveTab }) {
  const weakTopics = (profile?.weak_areas || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  const priorityTopics = (profile?.target_subjects || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
  const todayTasks = profile?.goal_type === 'exam'
    ? [
        'Revise the weakest subject first',
        'Solve one timed practice set',
        'Update your weak topic tracker',
      ]
    : [
        'Review your weak resume keywords',
        'Practice one mock interview round',
        'Follow today’s study plan items',
      ];

  const [stats, setStats] = useState({
    latestResumeScore: 0,
    interviewCount: 0,
    planCount: 0,
    completedTasks: 0,
    totalTasks: 3,
    goalPercent: 0,
  });

  useEffect(() => {
    if (!userId) return;

    const loadStats = async () => {
      try {
        const data = await getUserStats(userId);
        setStats({
          latestResumeScore: data.latestResumeScore || 0,
          interviewCount: data.interviewCount || 0,
          planCount: data.planCount || 0,
          completedTasks: data.completedTasks || 0,
          totalTasks: data.totalTasks || 3,
          goalPercent: data.goalPercent || 0,
        });
      } catch {
        // Keep zero state if data cannot be loaded.
      }
    };

    loadStats();
  }, [userId]);

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div>
        <h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>Welcome back, {user?.name || 'Student'}! 👋</h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>
          {profile?.goal || 'Here is your preparation overview for today.'}
        </p>
      </div>

      <div className="card" style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
        <div>
          <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Year / Branch</p>
          <h3 style={{ fontSize: '16px', fontWeight: '600' }}>{profile?.year || '--'} • {profile?.branch || '--'}</h3>
        </div>
        <div>
          <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Goal Type</p>
          <h3 style={{ fontSize: '16px', fontWeight: '600' }}>{profile?.goal_type || '--'}</h3>
        </div>
        <div>
          <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Days Left</p>
          <h3 style={{ fontSize: '16px', fontWeight: '600' }}>{profile?.days_left || '--'}</h3>
        </div>
        <div>
          <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Target</p>
          <h3 style={{ fontSize: '16px', fontWeight: '600' }}>{profile?.target_company || 'Set target'}</h3>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h3 style={{ fontWeight: '600' }}>Daily Goal</h3>
            <Target color="var(--accent-primary)" />
          </div>
          <div style={{ background: 'var(--bg-main)', height: '12px', borderRadius: '6px', overflow: 'hidden' }}>
            <div style={{ width: `${stats.goalPercent}%`, height: '100%', background: 'var(--accent-primary)', borderRadius: '6px' }} />
          </div>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
            {stats.goalPercent}% completed ({stats.completedTasks}/{stats.totalTasks} tasks)
          </p>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h3 style={{ fontWeight: '600' }}>Resume Score</h3>
            <FileCheck2 color="#3b82f6" />
          </div>
          <p style={{ fontSize: '32px', fontWeight: '700', color: 'var(--text-primary)' }}>
            {stats.latestResumeScore ? `${stats.latestResumeScore} / 100` : '-- / 100'}
          </p>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '12px', background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', padding: '4px 8px', borderRadius: '12px' }}>
              {stats.latestResumeScore ? 'Based on latest analysis' : 'No resume analysis yet'}
            </span>
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h3 style={{ fontWeight: '600' }}>Resume Readiness</h3>
            <Flame color="#eab308" />
          </div>
          <p style={{ fontSize: '32px', fontWeight: '700', color: 'var(--text-primary)' }}>
            {stats.latestResumeScore ? `${stats.latestResumeScore}%` : 'Not started'}
          </p>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
            {profile?.goal_type === 'placement' ? 'Placement readiness based on latest resume analysis.' : 'Resume analyzer is hidden for exam users.'}
          </p>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <h3 style={{ fontWeight: '600' }}>Today’s Tasks</h3>
          {todayTasks.map((task) => (
            <p key={task} style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>• {task}</p>
          ))}
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <h3 style={{ fontWeight: '600' }}>Priority Topics</h3>
          {priorityTopics.length ? priorityTopics.map((topic) => (
            <p key={topic} style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>• {topic}</p>
          )) : <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Set target subjects during onboarding.</p>}
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <h3 style={{ fontWeight: '600' }}>Weak Topics</h3>
          {weakTopics.length ? weakTopics.map((topic) => (
            <p key={topic} style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>• {topic}</p>
          )) : <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>Set weak areas during onboarding.</p>}
        </div>
      </div>

      <h2 style={{ fontSize: '20px', fontWeight: 'bold', marginTop: '16px' }}>Quick Access</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        {[
          ...(profile?.goal_type === 'placement'
            ? [{ id: 'resume', label: 'Analyze Resume', desc: 'Get ATS feedback' }]
            : []),
          { id: 'interview', label: 'Start Mock Interview', desc: 'Practice with AI' },
          { id: 'studyplan', label: 'Generate Study Plan', desc: 'Build daily roadmap' },
        ].map((item) => (
          <div 
            key={item.id}
            className="card" 
            style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '12px' }}
            onClick={() => setActiveTab(item.id)}
          >
            <h4 style={{ fontWeight: '600' }}>{item.label}</h4>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>{item.desc}</p>
            <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--accent-primary)', fontSize: '14px', fontWeight: '500' }}>
              Go <ArrowRight size={16} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
