import { useEffect, useState } from 'react';
import { CheckCircle, Flag } from 'lucide-react';
import { generateStudyPlan, getLatestStudyPlan } from '../api';

export default function StudyPlan({ userId }) {
  const [goal, setGoal] = useState('');
  const [daysLeft, setDaysLeft] = useState(30);
  const [level, setLevel] = useState('beginner');
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [plan, setPlan] = useState([]);

  useEffect(() => {
    if (!userId) return;

    const loadLatestPlan = async () => {
      try {
        const latest = await getLatestStudyPlan(userId);
        if (!latest) return;

        setGoal(latest.goal || '');
        setDaysLeft(latest.daysLeft || 30);
        setLevel(latest.level || 'beginner');
        setPlan(latest.plan || []);
        setGenerated(Boolean(latest.plan?.length));
      } catch {
        // Keep empty state if fetch fails.
      }
    };

    loadLatestPlan();
  }, [userId]);

  const handleGenerate = async (e) => {
    e.preventDefault();
    if (!userId) {
      setError('Please login first.');
      return;
    }

    if (!goal) return;
    setLoading(true);
    setError('');

    try {
      const data = await generateStudyPlan({ userId, goal, daysLeft, level });
      setPlan(data?.plan || []);
      setGenerated(true);
    } catch {
      setError('Unable to generate plan right now. Please try again.');
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '800px' }}>
      <div>
        <h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>Study Plan Generator</h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>Enter your placement or exam goal, and Gemini will create a structured roadmap for you.</p>
      </div>

      <div className="card">
        <form onSubmit={handleGenerate} style={{ display: 'grid', gridTemplateColumns: '1.4fr 0.6fr 0.6fr auto', gap: '12px' }}>
          <input 
            type="text" 
            placeholder="Goal: Crack SDE placement, improve DSA + React" 
            value={goal}
            onChange={(e) => setGoal(e.target.value)}
            style={{ flex: 1 }}
          />
          <input
            type="number"
            min="1"
            max="365"
            value={daysLeft}
            onChange={(e) => setDaysLeft(Number(e.target.value) || 30)}
            placeholder="Days left"
          />
          <select value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
          <button type="submit" className="btn btn-primary" disabled={loading}>
            {loading ? 'Generating...' : 'Generate Roadmap'}
          </button>
        </form>
        {error && <p style={{ marginTop: '12px', color: '#b45309', fontSize: '13px' }}>{error}</p>}
      </div>

      {generated && (
        <div className="card fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: 'var(--accent-primary)', fontWeight: 'bold', fontSize: '18px' }}>
            <Flag size={24} />
            Your Personalized Timeline
          </div>
          
          <div style={{ paddingLeft: '12px' }}>
            {plan.map((item, idx) => (
              <div key={idx} style={{ 
                position: 'relative', 
                paddingLeft: '32px', 
                paddingBottom: idx === plan.length - 1 ? '0' : '24px',
                borderLeft: idx === plan.length - 1 ? 'none' : '2px solid var(--border-color)',
                marginLeft: '12px'
              }}>
                <div style={{ 
                  position: 'absolute', left: '-13px', top: 0,
                  width: '24px', height: '24px', borderRadius: '50%', background: 'var(--bg-main)', border: '2px solid var(--accent-primary)',
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                  <div style={{ width: '10px', height: '10px', borderRadius: '50%', background: 'var(--accent-primary)' }} />
                </div>
                <div>
                  <span style={{ fontSize: '14px', color: 'var(--text-secondary)', fontWeight: '500' }}>{item.day}</span>
                  <h4 style={{ fontSize: '16px', fontWeight: '600', marginTop: '4px' }}>{item.title}</h4>
                  <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginTop: '8px', lineHeight: '1.5' }}>{item.desc}</p>
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '16px', background: 'var(--bg-main)', borderRadius: 'var(--radius-md)' }}>
            <CheckCircle size={20} color="var(--accent-primary)" />
            <span style={{ fontSize: '14px', fontWeight: '500' }}>Stick to this plan daily to achieve your goal!</span>
          </div>
        </div>
      )}
    </div>
  );
}
