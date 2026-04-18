import { useEffect, useState } from 'react';
import { ArrowRight, Target, FileCheck2, Flame, CheckCircle2, Circle } from 'lucide-react';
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

  let todayTasks = [];
  if (profile?.goal_type === 'exam') {
    todayTasks = [
      { id: 't1', text: 'Revise the weakest subject first' },
      { id: 't2', text: 'Solve one timed practice set' },
      { id: 't3', text: 'Update your weak topic tracker' },
    ];
  } else if (profile?.goal_type === 'both') {
    todayTasks = [
      { id: 't4', text: 'Revise the weakest subject first' },
      { id: 't5', text: 'Practice one mock interview round' },
      { id: 't6', text: 'Follow today’s study plan items' },
    ];
  } else {
    todayTasks = [
      { id: 't7', text: 'Review your weak resume keywords' },
      { id: 't8', text: 'Practice one mock interview round' },
      { id: 't9', text: 'Follow today’s study plan items' },
    ];
  }

  const [taskState, setTaskState] = useState({});
  const toggleTask = (taskId) => {
    setTaskState(prev => ({
      ...prev,
      [taskId]: !prev[taskId]
    }));
  };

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

      <div className="card" style={{ display: 'flex', flexWrap: 'wrap', gap: '24px', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
          <div>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Year / Branch</p>
            <h3 style={{ fontSize: '16px', fontWeight: '600' }}>{profile?.year || '--'} • {profile?.branch || '--'}</h3>
          </div>
          <div>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Goal Type</p>
            <h3 style={{ fontSize: '16px', fontWeight: '600', textTransform: 'capitalize' }}>{profile?.goal_type || '--'}</h3>
          </div>
          <div>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Days Left</p>
            <h3 style={{ fontSize: '16px', fontWeight: '600' }}>{profile?.days_left || '--'}</h3>
          </div>
          <div>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)' }}>Target</p>
            <h3 style={{ fontSize: '16px', fontWeight: '600', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '150px' }}>
              {profile?.target_company || 'Set target'}
            </h3>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', background: 'rgba(239, 68, 68, 0.1)', padding: '8px 16px', borderRadius: '12px' }}>
          <Flame color="#ef4444" size={20} />
          <div>
            <p style={{ fontSize: '12px', color: '#ef4444', fontWeight: '600', margin: 0 }}>Current Streak</p>
            <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#ef4444', margin: 0 }}>3 Days</h3>
          </div>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h3 style={{ fontWeight: '600' }}>Overall Progress</h3>
            <Target color="var(--accent-primary)" />
          </div>
          <div style={{ background: 'var(--bg-main)', height: '12px', borderRadius: '6px', overflow: 'hidden' }}>
            <div style={{ width: `${stats.goalPercent}%`, height: '100%', background: 'var(--accent-primary)', borderRadius: '6px', transition: 'width 0.5s ease-out' }} />
          </div>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>
            {stats.goalPercent}% platform readiness ({stats.completedTasks}/{stats.totalTasks} modules)
          </p>
        </div>

        {(profile?.goal_type === 'placement' || profile?.goal_type === 'both') && (
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h3 style={{ fontWeight: '600' }}>Resume Readiness</h3>
              <FileCheck2 color="#3b82f6" />
            </div>
            <p style={{ fontSize: '32px', fontWeight: '700', color: 'var(--text-primary)' }}>
              {stats.latestResumeScore ? `${stats.latestResumeScore}%` : 'Not started'}
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '12px', background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', padding: '4px 8px', borderRadius: '12px' }}>
                {stats.latestResumeScore ? 'Based on latest ATS analysis' : 'No resume analysis yet'}
              </span>
            </div>
          </div>
        )}

        {(profile?.goal_type === 'exam' || profile?.goal_type === 'both') && (
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h3 style={{ fontWeight: '600' }}>Exam Syllabus</h3>
              <FileCheck2 color="#10b981" />
            </div>
            <p style={{ fontSize: '32px', fontWeight: '700', color: 'var(--text-primary)' }}>
              0%
            </p>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '12px', background: 'rgba(16, 185, 129, 0.1)', color: '#10b981', padding: '4px 8px', borderRadius: '12px' }}>
                Track your syllabus completion
              </span>
            </div>
          </div>
        )}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px' }}>
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h3 style={{ fontWeight: '600' }}>Today’s Tasks</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {todayTasks.map((task) => {
              const isDone = taskState[task.id];
              return (
                <div 
                  key={task.id} 
                  onClick={() => toggleTask(task.id)}
                  style={{ 
                    display: 'flex', alignItems: 'center', gap: '12px', 
                    cursor: 'pointer',
                    padding: '8px', 
                    borderRadius: '8px',
                    transition: 'all 0.2s',
                    background: isDone ? 'var(--bg-main)' : 'transparent',
                    opacity: isDone ? 0.6 : 1
                  }}
                >
                  {isDone ? <CheckCircle2 color="#10b981" size={20} /> : <Circle color="var(--text-secondary)" size={20} />}
                  <span style={{ fontSize: '14px', textDecoration: isDone ? 'line-through' : 'none', color: isDone ? 'var(--text-secondary)' : 'var(--text-primary)' }}>
                    {task.text}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h3 style={{ fontWeight: '600' }}>Weak Topics</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            {weakTopics.length ? weakTopics.map((topic) => (
              <span key={topic} style={{ padding: '6px 12px', borderRadius: '16px', fontSize: '13px', background: 'rgba(239, 68, 68, 0.1)', color: '#ef4444', fontWeight: '500' }}>
                {topic}
              </span>
            )) : <p style={{ fontSize: '14px', color: 'var(--text-secondary)' }}>No weak areas set.</p>}
          </div>
        </div>
      </div>

      <h2 style={{ fontSize: '20px', fontWeight: 'bold', marginTop: '8px' }}>Quick Actions</h2>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        {[
          ...(profile?.goal_type === 'placement' || profile?.goal_type === 'both'
            ? [
                { id: 'resume', label: 'Analyze Resume', desc: 'Get ATS feedback' },
                { id: 'interview', label: 'Start Mock Interview', desc: 'Practice with AI' },
                { id: 'studyplan', label: 'Study Plan', desc: 'Build daily roadmap' },
                { id: 'dsa', label: 'DSA Practice', desc: 'Solve coding rounds' }
              ]
            : []),
          ...(profile?.goal_type === 'exam' || profile?.goal_type === 'both'
            ? [
                { id: 'examplan', label: 'Exam Planner', desc: 'Build revision timetable' },
                { id: 'pyq', label: 'PYQ Analyzer', desc: 'Analyze previous papers' },
                { id: 'revision', label: 'Quick Revision', desc: '1-day before prep' }
              ]
            : []),
        ].map((item) => (
          <div 
            key={item.id}
            className="card" 
            style={{ cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: '12px', transition: 'transform 0.2s', ':hover': { transform: 'translateY(-2px)' } }}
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
