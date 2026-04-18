import { useState } from 'react';
import { ArrowRight, Sparkles } from 'lucide-react';
import { upsertProfile, getProfile } from '../api';

export default function Onboarding({ user, profile, onComplete }) {
  const [form, setForm] = useState({
    year: profile?.year || '',
    branch: profile?.branch || '',
    goalType: profile?.goal_type || 'placement',
    daysLeft: profile?.days_left || '',
    weakAreas: profile?.weak_areas || '',
    targetCompany: profile?.target_company || '',
    targetSubjects: profile?.target_subjects || '',
    goal: profile?.goal || '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const updateField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user?.id) {
      setError('Please login first.');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await upsertProfile({
        id: user.id,
        email: user.email,
        full_name: user.name,
        year: form.year,
        branch: form.branch,
        goal_type: form.goalType,
        days_left: Number(form.daysLeft) || null,
        weak_areas: form.weakAreas,
        target_company: form.targetCompany,
        target_subjects: form.targetSubjects,
        goal: form.goal,
        onboarding_completed: true,
      });

      // Refetch profile to confirm onboarding_completed was saved
      const saved = await getProfile(user.id);
      if (saved) {
        onComplete(saved);
      } else {
        throw new Error('Profile save could not be confirmed.');
      }
    } catch (saveError) {
      try {
        await upsertProfile({
          id: user.id,
          email: user.email,
          full_name: user.name,
          year: form.year,
          branch: form.branch,
          goal_type: form.goalType,
          days_left: Number(form.daysLeft) || null,
          weak_areas: form.weakAreas,
          target_company: form.targetCompany,
          target_subjects: form.targetSubjects,
          goal: form.goal,
          onboarding_completed: true,
        });

        // Retry refetch after retry
        const saved = await getProfile(user.id);
        if (saved) {
          onComplete(saved);
        } else {
          setError('Profile was saved but could not be verified. Please refresh the page.');
        }
      } catch (fallbackError) {
        setError(saveError?.message || fallbackError?.message || 'Unable to save onboarding right now.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page fade-in" style={{ alignItems: 'flex-start' }}>
      <div className="card auth-card" style={{ maxWidth: '780px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: 'var(--accent-primary)', fontWeight: '700' }}>
          <Sparkles size={18} />
          Smart Onboarding
        </div>
        <h1>Tell PrepAI what you are preparing for</h1>
        <p>
          This is the step that turns PrepAI into a personalized mentor. We will use these details to build your plan,
          prioritize weak topics, and track readiness.
        </p>

        <form onSubmit={handleSubmit} className="auth-form">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '12px' }}>
            <label>
              Year
              <input
                type="text"
                placeholder="e.g. 3rd Year"
                value={form.year}
                onChange={(e) => updateField('year', e.target.value)}
              />
            </label>
            <label>
              Branch
              <input
                type="text"
                placeholder="e.g. CSE"
                value={form.branch}
                onChange={(e) => updateField('branch', e.target.value)}
              />
            </label>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: '12px' }}>
            <label>
              Goal Type
              <select value={form.goalType} onChange={(e) => updateField('goalType', e.target.value)}>
                <option value="placement">Placement Only</option>
                <option value="exam">Exams Only</option>
                <option value="both">Both (Best Option)</option>
              </select>
            </label>
            <label>
              Days Left
              <input
                type="number"
                min="1"
                placeholder="e.g. 25"
                value={form.daysLeft}
                onChange={(e) => updateField('daysLeft', e.target.value)}
              />
            </label>
          </div>

          <label>
            Weak Areas
            <input
              type="text"
              placeholder="e.g. Arrays, DBMS, OS"
              value={form.weakAreas}
              onChange={(e) => updateField('weakAreas', e.target.value)}
            />
          </label>

          {(form.goalType === 'placement' || form.goalType === 'both') && (
            <label>
              Target Company / Goal
              <input
                type="text"
                placeholder="e.g. Google or Frontend Engineer"
                value={form.targetCompany}
                onChange={(e) => updateField('targetCompany', e.target.value)}
              />
            </label>
          )}

          {(form.goalType === 'exam' || form.goalType === 'both') && (
            <label>
              Target Subjects
              <input
                type="text"
                placeholder="e.g. DSA, OS, DBMS"
                value={form.targetSubjects}
                onChange={(e) => updateField('targetSubjects', e.target.value)}
              />
            </label>
          )}

          <label>
            Main Goal
            <textarea
              rows={4}
              placeholder="e.g. Crack frontend engineer role in 30 days"
              value={form.goal}
              onChange={(e) => updateField('goal', e.target.value)}
            />
          </label>

          <button className="btn btn-primary" type="submit" disabled={loading} style={{ width: '100%' }}>
            {loading ? 'Saving...' : 'Build My Personalized Plan'}
            {!loading && <ArrowRight size={16} />}
          </button>
        </form>

        {error && <p style={{ color: '#b91c1c', fontSize: '13px' }}>{error}</p>}
      </div>
    </div>
  );
}
