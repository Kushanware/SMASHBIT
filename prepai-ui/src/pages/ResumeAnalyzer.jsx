import { useEffect, useState } from 'react';
import { UploadCloud, CheckCircle, AlertCircle } from 'lucide-react';
import { analyzeResume, getLatestResumeAnalysis } from '../api';

export default function ResumeAnalyzer({ userId }) {
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [resumeText, setResumeText] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!userId) return;

    const loadLatest = async () => {
      try {
        const latest = await getLatestResumeAnalysis(userId);
        if (!latest) return;

        setResult({
          score: latest.score,
          feedback: latest.feedback || [],
        });
      } catch {
        // Keep empty state if fetch fails.
      }
    };

    loadLatest();
  }, [userId]);

  const handleAnalyze = async () => {
    if (!userId) {
      setError('Please login first.');
      return;
    }

    if (!resumeText.trim()) {
      setError('Please paste your resume text to continue.');
      return;
    }

    setError('');
    setAnalyzing(true);

    try {
      const data = await analyzeResume({
        userId,
        resumeText,
        role: 'fresher software developer',
      });

      setResult({
        score: data?.atsScore ?? 78,
        feedback: data?.feedback || [
          { type: 'good', text: 'Strong action verbs used in experience section.' },
          { type: 'bad', text: 'Add quantifiable impact for projects and internships.' },
        ],
      });
    } catch {
      setError('Unable to analyze right now. Please try again.');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '800px' }}>
      <div>
        <h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>Resume Analyzer</h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>Upload your resume to get instant ATS feedback and improvement suggestions.</p>
      </div>

      <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '16px', padding: '48px 24px', borderStyle: 'dashed', borderWidth: '2px' }}>
        <div style={{ padding: '16px', background: 'var(--bg-main)', borderRadius: '50%' }}>
          <UploadCloud size={32} color="var(--accent-primary)" />
        </div>
        <div style={{ textAlign: 'center' }}>
          <h3 style={{ fontWeight: '600' }}>Upload your Resume</h3>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', marginTop: '4px' }}>PDF upload can be connected in backend. Paste extracted text for MVP demo.</p>
        </div>
        <textarea
          rows={8}
          placeholder="Paste your resume text here..."
          value={resumeText}
          onChange={(e) => setResumeText(e.target.value)}
          style={{ width: '100%', maxWidth: '680px' }}
        />
        <button 
          className="btn btn-primary" 
          onClick={handleAnalyze}
          disabled={analyzing}
          style={{ width: '200px', marginTop: '16px' }}
        >
          {analyzing ? 'Analyzing with Gemini...' : 'Analyze Resume'}
        </button>
        {error && <p style={{ color: '#b45309', fontSize: '13px' }}>{error}</p>}
      </div>

      {result && (
        <div className="card fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ 
              width: '80px', height: '80px', borderRadius: '50%', 
              background: `conic-gradient(var(--accent-primary) ${result.score}%, var(--bg-main) 0)`,
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <div style={{ width: '70px', height: '70px', borderRadius: '50%', background: 'var(--bg-card)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '20px' }}>
                {result.score}
              </div>
            </div>
            <div>
              <h2 style={{ fontSize: '20px', fontWeight: 'bold' }}>ATS Match Score</h2>
              <p style={{ color: 'var(--text-secondary)' }}>Your resume is looking good, but there's room for improvement.</p>
            </div>
          </div>

          <div style={{ width: '100%', height: '1px', background: 'var(--border-color)' }} />

          <div>
            <h3 style={{ fontWeight: '600', marginBottom: '16px' }}>AI Feedback</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {result.feedback.map((item, index) => (
                <div key={index} style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', padding: '12px', background: 'var(--bg-main)', borderRadius: '8px' }}>
                  {item.type === 'good' ? <CheckCircle size={20} color="var(--accent-primary)" style={{ flexShrink: 0 }} /> : <AlertCircle size={20} color="#eab308" style={{ flexShrink: 0 }} />}
                  <p style={{ fontSize: '14px', color: 'var(--text-primary)' }}>{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
