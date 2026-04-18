import { useEffect, useState } from 'react';
import { CheckCircle, Flag, Shield, Download, RefreshCw } from 'lucide-react';
import { generateStudyPlan, getLatestStudyPlan, checkDailyQuota, DAILY_LIMITS } from '../api';

function QuotaBadge({ used, limit }) {
  const remaining = limit - used;
  const isLow = remaining <= 1;
  const isExhausted = remaining <= 0;

  return (
    <div className="no-print" style={{
      display: 'inline-flex', alignItems: 'center', gap: 8,
      padding: '6px 14px', borderRadius: 10,
      background: isExhausted ? 'rgba(239,68,68,0.08)' : isLow ? 'rgba(245,158,11,0.08)' : 'rgba(16,185,129,0.08)',
      border: `1px solid ${isExhausted ? 'rgba(239,68,68,0.2)' : isLow ? 'rgba(245,158,11,0.2)' : 'rgba(16,185,129,0.2)'}`,
      fontSize: 12, fontWeight: 600,
      color: isExhausted ? '#ef4444' : isLow ? '#f59e0b' : '#10b981'
    }}>
      <Shield size={13} />
      {remaining}/{limit} plans left today
    </div>
  );
}

export default function StudyPlan({ userId }) {
  const [goal, setGoal] = useState('');
  const [daysLeft, setDaysLeft] = useState(30);
  const [dailyHours, setDailyHours] = useState(2);
  const [generated, setGenerated] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [plan, setPlan] = useState([]);
  const [quota, setQuota] = useState({ allowed: true, used: 0, limit: DAILY_LIMITS['studyplan-generate'] });

  useEffect(() => {
    if (!userId) return;

    const loadData = async () => {
      try {
        const [latest, q] = await Promise.all([
          getLatestStudyPlan(userId),
          checkDailyQuota(userId, 'studyplan-generate'),
        ]);

        if (latest) {
          setGoal(latest.goal || '');
          setDaysLeft(latest.daysLeft || 30);
          setPlan(latest.plan || []);
          setGenerated(Boolean(latest.plan?.length));
        }
        setQuota(q);
      } catch {
        // Keep empty state if fetch fails.
      }
    };

    loadData();
  }, [userId]);

  const handleGenerate = async (e) => {
    e?.preventDefault();
    if (!userId) {
      setError('Please login first.');
      return;
    }

    if (!goal.trim()) {
      setError('Please enter your target goal first.');
      return;
    }
    setLoading(true);
    setError('');

    try {
      const data = await generateStudyPlan({ 
        userId, 
        goal, 
        daysLeft, 
        level: `${dailyHours} hours/day` 
      });
      setPlan(data?.plan || []);
      setGenerated(true);

      // Refresh quota
      const q = await checkDailyQuota(userId, 'studyplan-generate');
      setQuota(q);
    } catch (err) {
      const msg = err?.message || '';
      if (msg.startsWith('QUOTA_EXCEEDED:')) {
        setError(msg.replace('QUOTA_EXCEEDED:', ''));
        const q = await checkDailyQuota(userId, 'studyplan-generate');
        setQuota(q);
      } else {
        setError(msg || 'Unable to generate plan right now. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };


  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '800px' }}>
      <style>{`
        @media print {
          .no-print { display: none !important; }
          .card { border: none !important; box-shadow: none !important; padding: 0 !important; }
        }
      `}</style>
      
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>Study Plan Generator</h1>
          <p className="no-print" style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>Enter your placement or exam goal, and AI will create a structured roadmap for you.</p>
        </div>
        <QuotaBadge used={quota.used} limit={quota.limit} />
      </div>

      <div className="card no-print">
        <form onSubmit={handleGenerate} style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
          <div style={{ flex: '2 1 200px' }}>
            <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '4px', display: 'block' }}>Target Goal</label>
            <input 
              type="text" 
              placeholder="e.g. SDE at Google, React Developer" 
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              style={{ width: '100%' }}
            />
          </div>
          <div style={{ flex: '1 1 100px' }}>
            <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '4px', display: 'block' }}>Days Left</label>
            <input
              type="number"
              min="1"
              max="365"
              value={daysLeft}
              onChange={(e) => setDaysLeft(Number(e.target.value) || 30)}
              style={{ width: '100%' }}
            />
          </div>
          <div style={{ flex: '1 1 100px' }}>
            <label style={{ fontSize: '12px', fontWeight: '600', color: 'var(--text-secondary)', marginBottom: '4px', display: 'block' }}>Hours / Day</label>
            <input
              type="number"
              min="1"
              max="24"
              value={dailyHours}
              onChange={(e) => setDailyHours(Number(e.target.value) || 2)}
              style={{ width: '100%' }}
            />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading || !quota.allowed} style={{ height: '42px', marginTop: '20px' }}>
            {loading ? 'Generating...' : !quota.allowed ? 'Limit Reached' : 'Generate Roadmap'}
          </button>
        </form>
        {error && <p style={{ marginTop: '12px', color: '#b45309', fontSize: '13px' }}>{error}</p>}
        
        {generated && !loading && (
          <p style={{ marginTop: '12px', fontSize: '12px', color: 'var(--text-secondary)' }}>
            💡 Your roadmap is auto-saved. Generating a new one uses quota.
          </p>
        )}
      </div>

      {generated && (
        <div className="card fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', color: 'var(--accent-primary)', fontWeight: 'bold', fontSize: '18px' }}>
              <Flag size={24} />
              Your Personalized Timeline
            </div>
            
            <div className="no-print" style={{ display: 'flex', gap: '8px' }}>
              <button className="btn btn-outline" onClick={() => window.print()} title="Export PDF">
                <Download size={16} /> Export
              </button>
              <button 
                className="btn btn-outline" 
                onClick={handleGenerate} 
                disabled={loading || !quota.allowed}
                title="Regenerate Plan"
              >
                <RefreshCw size={16} className={loading ? 'spin' : ''} /> Regenerate
              </button>
            </div>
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
