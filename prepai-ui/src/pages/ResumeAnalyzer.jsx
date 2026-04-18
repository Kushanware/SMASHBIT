import { useEffect, useState, useRef, useCallback } from 'react';
import {
  UploadCloud, CheckCircle, AlertCircle, FileText, Sparkles,
  TrendingUp, Clock, ChevronDown, ChevronUp, RefreshCw, Award,
  Briefcase, GraduationCap, Star, Zap, Target, Eye, BarChart3,
  FileUp, Trash2, Shield
} from 'lucide-react';
import { analyzeResume, getLatestResumeAnalysis, listResumeAnalyses, checkDailyQuota, DAILY_LIMITS } from '../api';
import { generateDSARoadmap } from '../roadmapApi';

function deriveRoleFromProfile(profile) {
  const goal = (profile?.goal || '').trim();
  const company = (profile?.target_company || '').trim();

  if (goal && company) return `${goal} at ${company}`;
  if (goal) return goal;
  if (company) return `Software Developer at ${company}`;
  return 'Software Developer';
}

/* ─── PDF text extraction ──────────────────────────────── */
async function extractTextFromPDF(file) {
  const pdfjsLib = await import('pdfjs-dist');
  pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.mjs`;

  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
  const pages = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    pages.push(content.items.map((item) => item.str).join(' '));
  }
  return pages.join('\n\n');
}

/* ─── Quota Badge ──────────────────────────────────────── */
function QuotaBadge({ used, limit }) {
  const remaining = limit - used;
  const isLow = remaining <= 1;
  const isExhausted = remaining <= 0;

  return (
    <div style={{
      display: 'inline-flex', alignItems: 'center', gap: 8,
      padding: '8px 16px', borderRadius: 12,
      background: isExhausted ? 'rgba(239,68,68,0.08)' : isLow ? 'rgba(245,158,11,0.08)' : 'rgba(16,185,129,0.08)',
      border: `1px solid ${isExhausted ? 'rgba(239,68,68,0.2)' : isLow ? 'rgba(245,158,11,0.2)' : 'rgba(16,185,129,0.2)'}`,
      fontSize: 13, fontWeight: 600,
      color: isExhausted ? '#ef4444' : isLow ? '#f59e0b' : '#10b981'
    }}>
      <Shield size={14} />
      <span>{remaining}/{limit} analyses left today</span>
    </div>
  );
}

/* ─── Animated Score Ring ──────────────────────────────── */
function ScoreRing({ score, size = 160, strokeWidth = 10 }) {
  const [animatedScore, setAnimatedScore] = useState(0);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  useEffect(() => {
    const duration = 1400;
    const startTime = performance.now();
    const ease = (t) => 1 - Math.pow(1 - t, 3);

    function animate(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const val = Math.round(ease(progress) * score);
      setAnimatedScore(val);
      if (progress < 1) requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);
  }, [score]);

  const getScoreColor = (s) => {
    if (s >= 80) return '#10b981';
    if (s >= 60) return '#f59e0b';
    return '#ef4444';
  };

  const getScoreLabel = (s) => {
    if (s >= 80) return 'Excellent';
    if (s >= 60) return 'Good';
    if (s >= 40) return 'Needs Work';
    return 'Poor';
  };

  const color = getScoreColor(score);
  const offset = circumference - (animatedScore / 100) * circumference;

  return (
    <div style={{ position: 'relative', width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--border-color)" strokeWidth={strokeWidth} opacity={0.3} />
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke={color} strokeWidth={strokeWidth} strokeDasharray={circumference} strokeDashoffset={offset} strokeLinecap="round" style={{ transition: 'stroke-dashoffset 0.1s ease' }} />
      </svg>
      <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontSize: size * 0.25, fontWeight: 800, color, fontFamily: 'Space Grotesk, sans-serif' }}>{animatedScore}</span>
        <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600, marginTop: 2 }}>{getScoreLabel(score)}</span>
      </div>
    </div>
  );
}

/* ─── Category Badge ──────────────────────────────────── */
function CategoryBadge({ label, icon: Icon, count, color }) {
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 14px', borderRadius: 999, background: `${color}14`, color, fontSize: 13, fontWeight: 600 }}>
      <Icon size={14} />
      {label}
      {count != null && <span style={{ background: `${color}22`, padding: '1px 7px', borderRadius: 999, fontSize: 11, fontWeight: 700 }}>{count}</span>}
    </div>
  );
}

/* ─── Feedback Card ───────────────────────────────────── */
function FeedbackItem({ item, index }) {
  const isGood = item.type === 'good';
  const color = isGood ? '#10b981' : '#f59e0b';
  const bgColor = isGood ? 'rgba(16, 185, 129, 0.06)' : 'rgba(245, 158, 11, 0.06)';
  const borderColor = isGood ? 'rgba(16, 185, 129, 0.15)' : 'rgba(245, 158, 11, 0.15)';

  return (
    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14, padding: '16px 20px', background: bgColor, borderRadius: 12, border: `1px solid ${borderColor}`, animation: `fadeIn 0.4s ease-out ${index * 0.1}s both` }}>
      <div style={{ width: 32, height: 32, borderRadius: 8, background: `${color}18`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        {isGood ? <CheckCircle size={18} color={color} /> : <AlertCircle size={18} color={color} />}
      </div>
      <div style={{ flex: 1 }}>
        <span style={{ display: 'inline-block', fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color, marginBottom: 4 }}>{isGood ? 'Strength' : 'Improvement'}</span>
        <p style={{ fontSize: 14, color: 'var(--text-primary)', lineHeight: 1.6, margin: 0 }}>{item.text}</p>
      </div>
    </div>
  );
}

/* ─── History Item ─────────────────────────────────────── */
function HistoryItem({ analysis, isLatest, onClick }) {
  const date = new Date(analysis.created_at);
  const scoreColor = analysis.ats_score >= 80 ? '#10b981' : analysis.ats_score >= 60 ? '#f59e0b' : '#ef4444';

  return (
    <button onClick={onClick} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 18px', background: isLatest ? 'rgba(16, 185, 129, 0.06)' : 'var(--bg-main)', border: `1px solid ${isLatest ? 'rgba(16,185,129,0.2)' : 'var(--border-color)'}`, borderRadius: 12, cursor: 'pointer', textAlign: 'left', width: '100%', transition: 'all 0.2s ease' }}
      onMouseEnter={(e) => { e.currentTarget.style.transform = 'translateY(-1px)'; e.currentTarget.style.boxShadow = 'var(--shadow-sm)'; }}
      onMouseLeave={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none'; }}
    >
      <div style={{ width: 44, height: 44, borderRadius: 10, background: `${scoreColor}14`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <span style={{ fontSize: 16, fontWeight: 800, color: scoreColor, fontFamily: 'Space Grotesk' }}>{analysis.ats_score}</span>
      </div>
      <div style={{ flex: 1 }}>
        <p style={{ fontSize: 14, fontWeight: 600, margin: 0 }}>{analysis.role || 'Resume Analysis'}{isLatest && <span style={{ marginLeft: 8, fontSize: 10, padding: '2px 8px', borderRadius: 999, background: 'var(--accent-primary)', color: 'white', fontWeight: 700, verticalAlign: 'middle' }}>LATEST</span>}</p>
        <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: '2px 0 0' }}>{date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} · {date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</p>
      </div>
      <TrendingUp size={16} color="var(--text-secondary)" />
    </button>
  );
}

/* ─── Main Component ──────────────────────────────────── */
export default function ResumeAnalyzer({ userId, profile, onProfileSaved }) {
  const [mode, setMode] = useState('upload');
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const [resumeText, setResumeText] = useState('');
  const [error, setError] = useState('');
  const [fileName, setFileName] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [targetRole, setTargetRole] = useState(deriveRoleFromProfile(profile));
  const [history, setHistory] = useState([]);
  const [showHistory, setShowHistory] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [roadmap, setRoadmap] = useState(null);
  const [roadmapLoading, setRoadmapLoading] = useState(false);
  const [roadmapError, setRoadmapError] = useState('');
  const [quota, setQuota] = useState({ allowed: true, used: 0, limit: DAILY_LIMITS['resume-analyze'] });
  const fileInputRef = useRef(null);

  /* Load latest result, history, and quota */
  useEffect(() => {
    if (!userId) return;

    const loadData = async () => {
      try {
        const [latest, analyses, q] = await Promise.all([
          getLatestResumeAnalysis(userId),
          listResumeAnalyses(userId, 10),
          checkDailyQuota(userId, 'resume-analyze'),
        ]);

        if (latest) {
          setResult({ score: latest.score, feedback: latest.feedback || [], role: latest.role, createdAt: latest.createdAt });
        }
        setHistory(analyses || []);
        setQuota(q);
      } catch { /* silent */ }
    };

    loadData();
  }, [userId]);

  useEffect(() => {
    setTargetRole(deriveRoleFromProfile(profile));
  }, [profile]);

  const handleGenerateRoadmap = useCallback(async (sourceResult = result) => {
    if (!userId || !sourceResult) return;

    setRoadmapLoading(true);
    setRoadmapError('');

    try {
      const generated = await generateDSARoadmap({
        resumeText,
        role: sourceResult.role || targetRole || profile?.target_company || 'Software Developer',
        atsScore: sourceResult.score,
        feedback: sourceResult.feedback || [],
        targetCompany: profile?.target_company || '',
      });

      setRoadmap(generated);
    } catch (err) {
      console.error('Error generating roadmap:', err);
      setRoadmapError('Unable to generate a roadmap right now.');
    } finally {
      setRoadmapLoading(false);
    }
  }, [profile?.target_company, result, resumeText, targetRole, userId]);

  /* File handler */
  const handleFile = useCallback(async (file) => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) { setError('File too large. Maximum 10MB.'); return; }

    setError('');
    setFileName(file.name);

    if (file.type === 'application/pdf') {
      setExtracting(true);
      try {
        const text = await extractTextFromPDF(file);
        if (!text.trim()) { setError('Could not extract text. Try pasting manually.'); setFileName(''); }
        else setResumeText(text);
      } catch { setError('Error reading PDF. Try pasting instead.'); setFileName(''); }
      finally { setExtracting(false); }
    } else if (file.type === 'text/plain' || file.name.endsWith('.txt')) {
      setResumeText(await file.text());
    } else { setError('Please upload a PDF or TXT file.'); setFileName(''); }
  }, []);

  const handleDragOver = useCallback((e) => { e.preventDefault(); setDragOver(true); }, []);
  const handleDragLeave = useCallback((e) => { e.preventDefault(); setDragOver(false); }, []);
  const handleDrop = useCallback((e) => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer?.files?.[0]); }, [handleFile]);

  /* Analyze */
  const handleAnalyze = async () => {
    if (!userId) { setError('Please login first.'); return; }
    if (!resumeText.trim()) { setError('Please upload or paste your resume to continue.'); return; }

    setError('');
    setAnalyzing(true);

    try {
      const resolvedRole = targetRole || deriveRoleFromProfile(profile);
      const data = await analyzeResume({ userId, resumeText, role: resolvedRole });
      const newResult = {
        score: data?.atsScore ?? 78,
        feedback: data?.feedback || [
          { type: 'good', text: 'Strong action verbs used in experience section.' },
          { type: 'bad', text: 'Add quantifiable impact for projects and internships.' },
        ],
        role: resolvedRole,
        createdAt: new Date().toISOString(),
      };
      setResult(newResult);
      void handleGenerateRoadmap(newResult);

      // Adaptation Engine: Update weak topics based on improvements
      if (profile && onProfileSaved) {
        const existingWeakStr = profile.weak_areas || '';
        const existingWeak = existingWeakStr.split(',').map(s=>s.trim()).filter(Boolean);
        
        let newWeakAdded = false;
        newResult.feedback.filter(f => f.type === 'bad').forEach(f => {
          // Add generic topic based on resume analysis
          if (f.text.toLowerCase().includes('ats') || f.text.toLowerCase().includes('format')) {
             if (!existingWeak.includes('Resume Formatting')) { existingWeak.push('Resume Formatting'); newWeakAdded = true; }
          } else if (f.text.toLowerCase().includes('metric') || f.text.toLowerCase().includes('quant')) {
             if (!existingWeak.includes('Resume Metrics')) { existingWeak.push('Resume Metrics'); newWeakAdded = true; }
          } else {
             if (!existingWeak.includes('Resume Content')) { existingWeak.push('Resume Content'); newWeakAdded = true; }
          }
        });

        if (newWeakAdded) {
          const { upsertProfile } = await import('../api');
          const newProfile = { ...profile, weak_areas: existingWeak.join(', ') };
          const savedProfile = await upsertProfile(newProfile);
          if (savedProfile) onProfileSaved(savedProfile);
        }
      }

      // Refresh history and quota
      const [analyses, q] = await Promise.all([
        listResumeAnalyses(userId, 10),
        checkDailyQuota(userId, 'resume-analyze'),
      ]);
      setHistory(analyses || []);
      setQuota(q);
    } catch (err) {
      const msg = err?.message || '';
      if (msg.startsWith('QUOTA_EXCEEDED:')) {
        setError(msg.replace('QUOTA_EXCEEDED:', ''));
      } else {
        setError('Unable to analyze right now. Please try again.');
      }
    } finally {
      setAnalyzing(false);
    }
  };

  /* Reset */
  const handleReset = () => {
    setResumeText(''); setFileName(''); setError(''); setResult(null);
    setRoadmap(null);
    setRoadmapError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const strengths = result?.feedback?.filter((f) => f.type === 'good') || [];
  const improvements = result?.feedback?.filter((f) => f.type === 'bad') || [];

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 28, maxWidth: 920, width: '100%' }}>

      {/* ─── Header ──────────────────────────────────── */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>

          {/* DSA Roadmap */}
          {(roadmap || roadmapLoading || roadmapError) && (
            <div className="card" style={{ padding: 24 }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
                <h3 style={{ fontWeight: 700, fontSize: 17, display: 'flex', alignItems: 'center', gap: 8, margin: 0 }}>
                  <Target size={18} color="var(--accent-primary)" /> Resume-Based DSA Roadmap
                </h3>
                <button className="btn btn-outline" onClick={() => handleGenerateRoadmap()} disabled={roadmapLoading || !result} style={{ gap: 6 }}>
                  {roadmapLoading ? <RefreshCw size={16} className="spin-icon" /> : <Sparkles size={16} />}
                  {roadmapLoading ? 'Generating...' : roadmap ? 'Regenerate Roadmap' : 'Generate Roadmap'}
                </button>
              </div>

              {roadmapError && (
                <div style={{ marginBottom: 14, padding: '10px 14px', borderRadius: 10, background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.15)', color: '#ef4444', fontSize: 13 }}>
                  {roadmapError}
                </div>
              )}

              {roadmapLoading && !roadmap && (
                <p style={{ color: 'var(--text-secondary)', fontSize: 14, margin: 0 }}>Analyzing your resume and mapping the best DSA question types...</p>
              )}

              {roadmap && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                  <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.6, margin: 0 }}>{roadmap.summary}</p>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 14 }}>
                    {roadmap.phases.map((phase, index) => (
                      <div key={`${phase.phase}-${index}`} style={{ padding: 16, borderRadius: 14, background: 'var(--bg-main)', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: 10 }}>
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                          <h4 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>{phase.phase}</h4>
                          <span style={{ fontSize: 12, padding: '4px 8px', borderRadius: 999, background: 'rgba(59,130,246,0.1)', color: '#3b82f6', fontWeight: 600 }}>{phase.difficulty}</span>
                        </div>
                        <p style={{ margin: 0, fontSize: 14, color: 'var(--text-primary)', fontWeight: 600 }}>{phase.focus}</p>
                        <p style={{ margin: 0, fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>{phase.reason}</p>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                          <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Solve these question types</span>
                          <ul style={{ margin: 0, paddingLeft: 18, color: 'var(--text-secondary)', fontSize: 13, lineHeight: 1.5 }}>
                            {phase.questionTypes.map((item) => (
                              <li key={item}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
            <div style={{ width: 40, height: 40, borderRadius: 12, background: 'linear-gradient(135deg, var(--accent-primary), #34d399)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <FileText size={20} color="white" />
            </div>
            <h1 style={{ fontSize: 26, fontWeight: 800, margin: 0 }}>Resume Review</h1>
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: 15, lineHeight: 1.6 }}>Upload your resume and get AI-powered ATS feedback, section analysis, and actionable improvements.</p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <QuotaBadge used={quota.used} limit={quota.limit} />
          {history.length > 0 && (
            <button className="btn btn-outline" onClick={() => setShowHistory(!showHistory)} style={{ gap: 6 }}>
              <Clock size={16} /> History ({history.length})
              {showHistory ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
            </button>
          )}
        </div>
      </div>

      {/* ─── History Panel ────────────────────────────── */}
      {showHistory && history.length > 0 && (
        <div className="card fade-in" style={{ padding: 20 }}>
          <h3 style={{ fontWeight: 700, fontSize: 16, marginBottom: 14, display: 'flex', alignItems: 'center', gap: 8 }}>
            <BarChart3 size={18} color="var(--accent-primary)" /> Analysis History
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, maxHeight: 300, overflowY: 'auto' }}>
            {history.map((h, i) => <HistoryItem key={h.id} analysis={h} isLatest={i === 0} onClick={() => setShowHistory(false)} />)}
          </div>
        </div>
      )}

      {/* ─── Upload Section ───────────────────────────── */}
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {/* Mode Tabs */}
        <div style={{ display: 'flex', borderBottom: '1px solid var(--border-color)', background: 'var(--bg-main)' }}>
          {[{ id: 'upload', label: 'Upload File', icon: FileUp }, { id: 'paste', label: 'Paste Text', icon: FileText }].map((tab) => {
            const Icon = tab.icon;
            const isActive = mode === tab.id;
            return (
              <button key={tab.id} onClick={() => setMode(tab.id)} style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '14px 20px', border: 'none', cursor: 'pointer', background: isActive ? 'var(--bg-card)' : 'transparent', color: isActive ? 'var(--accent-primary)' : 'var(--text-secondary)', fontWeight: isActive ? 700 : 500, fontSize: 14, borderBottom: isActive ? '2px solid var(--accent-primary)' : '2px solid transparent', transition: 'all 0.2s ease' }}>
                <Icon size={16} /> {tab.label}
              </button>
            );
          })}
        </div>

        <div style={{ padding: 28 }}>
          {/* Target Role */}
          <div style={{ marginBottom: 20 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 8 }}>
              <Briefcase size={14} /> Target Role (from your profile)
            </label>
            <input type="text" value={targetRole} onChange={(e) => setTargetRole(e.target.value)} placeholder="e.g., Software Developer, Data Analyst" style={{ maxWidth: 480 }} />
            <p style={{ marginTop: 6, fontSize: 12, color: 'var(--text-secondary)' }}>
              Resume weaknesses are analyzed against this role context using Gemini.
            </p>
          </div>

          {mode === 'upload' ? (
            <div onDragOver={handleDragOver} onDragLeave={handleDragLeave} onDrop={handleDrop} onClick={() => fileInputRef.current?.click()}
              style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 16, padding: '48px 24px', borderRadius: 16, cursor: 'pointer', border: `2px dashed ${dragOver ? 'var(--accent-primary)' : 'var(--border-color)'}`, background: dragOver ? 'rgba(16, 185, 129, 0.04)' : 'var(--bg-main)', transition: 'all 0.3s ease' }}>
              <input ref={fileInputRef} type="file" accept=".pdf,.txt" style={{ display: 'none' }} onChange={(e) => handleFile(e.target.files?.[0])} />

              {extracting ? (
                <>
                  <div style={{ width: 56, height: 56, borderRadius: '50%', border: '3px solid var(--border-color)', borderTopColor: 'var(--accent-primary)', animation: 'spin 0.8s linear infinite' }} />
                  <p style={{ fontWeight: 600, color: 'var(--accent-primary)' }}>Extracting text from PDF...</p>
                </>
              ) : fileName ? (
                <>
                  <div style={{ width: 56, height: 56, borderRadius: 14, background: 'rgba(16, 185, 129, 0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <FileText size={28} color="var(--accent-primary)" />
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <p style={{ fontWeight: 600, fontSize: 15 }}>{fileName}</p>
                    <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>{resumeText ? `${resumeText.length.toLocaleString()} characters extracted` : 'Processing...'}</p>
                  </div>
                  <button className="btn btn-outline" onClick={(e) => { e.stopPropagation(); handleReset(); }} style={{ fontSize: 13, padding: '6px 16px', gap: 6 }}>
                    <Trash2 size={14} /> Remove
                  </button>
                </>
              ) : (
                <>
                  <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'linear-gradient(135deg, rgba(16,185,129,0.1), rgba(52,211,153,0.1))', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <UploadCloud size={30} color="var(--accent-primary)" />
                  </div>
                  <div style={{ textAlign: 'center' }}>
                    <p style={{ fontWeight: 700, fontSize: 16 }}>Drop your resume here</p>
                    <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 6 }}>or <span style={{ color: 'var(--accent-primary)', fontWeight: 600 }}>click to browse</span></p>
                  </div>
                  <div style={{ display: 'flex', gap: 12, marginTop: 4 }}>
                    {['PDF', 'TXT'].map((type) => <span key={type} style={{ padding: '4px 12px', borderRadius: 999, background: 'var(--bg-card)', border: '1px solid var(--border-color)', fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)' }}>.{type.toLowerCase()}</span>)}
                  </div>
                  <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>Maximum file size: 10MB</p>
                </>
              )}
            </div>
          ) : (
            <div>
              <textarea rows={12} placeholder={"Paste your complete resume text here...\n\nInclude all sections: Contact Info, Summary, Experience, Education, Skills, Projects, Certifications, etc."} value={resumeText} onChange={(e) => { setResumeText(e.target.value); setError(''); }} style={{ width: '100%', resize: 'vertical', minHeight: 200, fontFamily: 'inherit', lineHeight: 1.6 }} />
              {resumeText && <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 8, textAlign: 'right' }}>{resumeText.length.toLocaleString()} characters</p>}
            </div>
          )}

          {/* Error */}
          {error && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', marginTop: 16, borderRadius: 10, background: 'rgba(239, 68, 68, 0.08)', border: '1px solid rgba(239, 68, 68, 0.15)', color: '#ef4444', fontSize: 13, fontWeight: 500 }}>
              <AlertCircle size={16} /> {error}
            </div>
          )}

          {/* Actions */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginTop: 20, flexWrap: 'wrap' }}>
            <button className="btn btn-primary" onClick={handleAnalyze} disabled={analyzing || !resumeText.trim() || !quota.allowed}
              style={{ padding: '12px 28px', fontSize: 15, fontWeight: 700, gap: 8, opacity: (analyzing || !resumeText.trim() || !quota.allowed) ? 0.6 : 1, cursor: (analyzing || !resumeText.trim() || !quota.allowed) ? 'not-allowed' : 'pointer' }}>
              {analyzing ? (<><RefreshCw size={18} className="spin-icon" /> Analyzing with AI...</>) : !quota.allowed ? (<><Shield size={18} /> Limit Reached</>) : (<><Sparkles size={18} /> Analyze Resume</>)}
            </button>
            {result && <button className="btn btn-outline" onClick={handleReset} style={{ gap: 6 }}><RefreshCw size={16} /> New Analysis</button>}
          </div>
        </div>
      </div>

      {/* ─── Results Section ──────────────────────────── */}
      {result && (
        <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          {/* Score + Summary */}
          <div style={{ display: 'grid', gridTemplateColumns: 'auto 1fr', gap: 28, alignItems: 'center' }}>
            <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12, padding: 28, minWidth: 200 }}>
              <ScoreRing score={result.score} />
              <div style={{ textAlign: 'center' }}>
                <h3 style={{ fontSize: 16, fontWeight: 700 }}>ATS Score</h3>
                <p style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>out of 100 points</p>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div className="card" style={{ padding: 20 }}>
                <h3 style={{ fontSize: 17, fontWeight: 700, marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <Eye size={18} color="var(--accent-primary)" /> Analysis Overview
                </h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: 14, lineHeight: 1.7 }}>
                  {result.score >= 80 ? 'Your resume is strong and well-optimized for ATS systems. Minor refinements could push it further.'
                    : result.score >= 60 ? 'Your resume has a solid foundation but needs targeted improvements to pass more ATS filters.'
                      : 'Your resume needs significant restructuring to improve ATS compatibility and keyword optimization.'}
                </p>
                {result.role && <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12, fontSize: 13 }}><Briefcase size={14} color="var(--text-secondary)" /><span style={{ color: 'var(--text-secondary)' }}>Analyzed for:</span><span style={{ fontWeight: 600 }}>{result.role}</span></div>}
                {result.createdAt && <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6, fontSize: 13 }}><Clock size={14} color="var(--text-secondary)" /><span style={{ color: 'var(--text-secondary)' }}>{new Date(result.createdAt).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</span></div>}
              </div>
              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <CategoryBadge label="Strengths" icon={CheckCircle} count={strengths.length} color="#10b981" />
                <CategoryBadge label="Improvements" icon={AlertCircle} count={improvements.length} color="#f59e0b" />
                <CategoryBadge label="Sections" icon={Target} count={result.feedback.length} color="#6366f1" />
              </div>
            </div>
          </div>

          {/* Detailed Feedback */}
          <div className="card" style={{ padding: 24 }}>
            <h3 style={{ fontWeight: 700, fontSize: 17, marginBottom: 20, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Sparkles size={18} color="var(--accent-primary)" /> AI-Powered Feedback
            </h3>
            {strengths.length > 0 && (
              <div style={{ marginBottom: 24 }}>
                <h4 style={{ fontSize: 13, fontWeight: 700, color: '#10b981', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}><Award size={15} /> What's Working Well</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{strengths.map((item, i) => <FeedbackItem key={i} item={item} index={i} />)}</div>
              </div>
            )}
            {improvements.length > 0 && (
              <div>
                <h4 style={{ fontSize: 13, fontWeight: 700, color: '#f59e0b', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 12, display: 'flex', alignItems: 'center', gap: 6 }}><Zap size={15} /> Areas to Improve</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>{improvements.map((item, i) => <FeedbackItem key={i} item={item} index={i + strengths.length} />)}</div>
              </div>
            )}
          </div>

          {/* Pro Tips */}
          <div className="card" style={{ padding: 24, background: 'linear-gradient(135deg, rgba(16,185,129,0.04), rgba(52,211,153,0.04))', borderColor: 'rgba(16,185,129,0.15)' }}>
            <h3 style={{ fontWeight: 700, fontSize: 16, marginBottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}><GraduationCap size={18} color="var(--accent-primary)" /> Pro Tips</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: 14 }}>
              {[
                { icon: Star, tip: 'Use keywords from the job description to match ATS filters' },
                { icon: Target, tip: 'Quantify achievements: "Increased revenue by 30%"' },
                { icon: Award, tip: 'Use consistent formatting with clear section headers' },
                { icon: Zap, tip: 'Keep your resume concise: 1 page for freshers, 2 for experienced' },
              ].map((item, i) => (
                <div key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '10px 14px', borderRadius: 10, background: 'var(--bg-card)', border: '1px solid var(--border-color)' }}>
                  <item.icon size={16} color="var(--accent-primary)" style={{ flexShrink: 0, marginTop: 2 }} />
                  <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5, margin: 0 }}>{item.tip}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        .spin-icon { animation: spin 1s linear infinite; }
        @media (max-width: 640px) { div[style*="grid-template-columns: auto 1fr"] { grid-template-columns: 1fr !important; } }
      `}</style>
    </div>
  );
}
