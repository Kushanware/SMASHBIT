import { useEffect, useState } from 'react';
import { getProfile, listInterviewSessions, listResumeAnalyses, listStudyPlans, upsertProfile } from '../api';

export default function Profile({ user, userId, profile, onProfileSaved }) {
  const [year, setYear] = useState('');
  const [branch, setBranch] = useState('');
  const [goalType, setGoalType] = useState('placement');
  const [daysLeft, setDaysLeft] = useState('');
  const [weakAreas, setWeakAreas] = useState('');
  const [targetCompany, setTargetCompany] = useState('Google');
  const [targetSubjects, setTargetSubjects] = useState('');
  const [goal, setGoal] = useState('Crack frontend engineer placement in 60 days');
  const [status, setStatus] = useState('');
  const [history, setHistory] = useState({
    resumes: [],
    interviews: [],
    plans: [],
  });

  useEffect(() => {
    if (!userId) return;

    const loadProfile = async () => {
      try {
        const [data, resumes, interviews, plans] = await Promise.all([
          getProfile(userId),
          listResumeAnalyses(userId, 5),
          listInterviewSessions(userId, 5),
          listStudyPlans(userId, 5),
        ]);

        const source = data || profile || {};

        setYear(source.year || '');
        setBranch(source.branch || '');
        setGoalType(source.goal_type || 'placement');
        setDaysLeft(source.days_left || '');
        setWeakAreas(source.weak_areas || '');
        setTargetCompany(source.target_company || 'Google');
        setTargetSubjects(source.target_subjects || '');
        setGoal(source.goal || 'Crack frontend engineer placement in 60 days');
        setHistory({
          resumes,
          interviews,
          plans,
        });
      } catch {
        // Keep local defaults if profile is unavailable.
      }
    };

    loadProfile();
  }, [userId, profile]);

  const saveProfile = async () => {
    if (!userId) {
      setStatus('Please login first.');
      return;
    }

    setStatus('Saving...');

    try {
      const saved = await upsertProfile({
        id: userId,
        email: user?.email,
        full_name: user?.name || 'Student',
        year,
        branch,
        goal_type: goalType,
        days_left: Number(daysLeft) || null,
        weak_areas: weakAreas,
        target_company: targetCompany,
        target_subjects: targetSubjects,
        goal,
        onboarding_completed: Boolean(year && branch && daysLeft && weakAreas),
      });
      onProfileSaved?.(saved);
      setStatus('Saved successfully.');
    } catch {
      setStatus('Unable to save right now.');
    }
  };

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '840px' }}>
      <div>
        <h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>Profile</h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>
          Manage your preparation identity and long-term objective.
        </p>
      </div>

      <div className="card" style={{ display: 'grid', gap: '16px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '12px' }}>
          <label>
            Year
            <input value={year} onChange={(e) => setYear(e.target.value)} placeholder="e.g. 3rd Year" />
          </label>
          <label>
            Branch
            <input value={branch} onChange={(e) => setBranch(e.target.value)} placeholder="e.g. CSE" />
          </label>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '12px' }}>
          <label>
            Goal Type
            <select value={goalType} onChange={(e) => setGoalType(e.target.value)}>
              <option value="placement">Placement</option>
              <option value="exam">Exam</option>
            </select>
          </label>
          <label>
            Days Left
            <input type="number" value={daysLeft} onChange={(e) => setDaysLeft(e.target.value)} placeholder="e.g. 25" />
          </label>
        </div>
        <label>
          Weak Areas
          <input value={weakAreas} onChange={(e) => setWeakAreas(e.target.value)} placeholder="Arrays, DBMS, OS" />
        </label>
        <label>
          Full Name
          <input value={user?.name || 'Student'} readOnly />
        </label>
        <label>
          Email
          <input value={user?.email || 'student@example.com'} readOnly />
        </label>
        <label>
          Target Company
          <input
            value={targetCompany}
            onChange={(e) => setTargetCompany(e.target.value)}
            placeholder="e.g., Amazon, Microsoft"
          />
        </label>
        <label>
          Target Subjects
          <input value={targetSubjects} onChange={(e) => setTargetSubjects(e.target.value)} placeholder="DSA, OS, DBMS" />
        </label>
        <label>
          Primary Goal
          <textarea
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            rows={4}
            placeholder="Your interview and placement objective"
          />
        </label>
        <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
          <button type="button" className="btn btn-primary" onClick={saveProfile}>Save Profile</button>
          {status && <span style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>{status}</span>}
        </div>
      </div>

      <div className="card" style={{ display: 'grid', gap: '10px' }}>
        <h2 style={{ fontSize: '18px', fontWeight: '600' }}>Saved History</h2>
        <div style={{ display: 'grid', gap: '12px' }}>
          <div>
            <h3 style={{ fontSize: '15px', fontWeight: '600' }}>Resume Analyses</h3>
            {history.resumes.length ? (
              history.resumes.map((item) => (
                <p key={item.id} style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>
                  Score {item.ats_score}/100 • {new Date(item.created_at).toLocaleString()}
                </p>
              ))
            ) : (
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>No resume analyses yet.</p>
            )}
          </div>

          <div>
            <h3 style={{ fontSize: '15px', fontWeight: '600' }}>Interview Sessions</h3>
            {history.interviews.length ? (
              history.interviews.map((item) => (
                <p key={item.id} style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>
                  {item.interview_type} • {new Date(item.created_at).toLocaleString()}
                </p>
              ))
            ) : (
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>No interview sessions yet.</p>
            )}
          </div>

          <div>
            <h3 style={{ fontSize: '15px', fontWeight: '600' }}>Study Plans</h3>
            {history.plans.length ? (
              history.plans.map((item) => (
                <p key={item.id} style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>
                  {item.goal} ({item.level || 'n/a'}) • {new Date(item.created_at).toLocaleString()}
                </p>
              ))
            ) : (
              <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginTop: '4px' }}>No study plans yet.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
