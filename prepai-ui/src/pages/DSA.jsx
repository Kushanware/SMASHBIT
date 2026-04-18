import { useState } from 'react';
import { Play, Code2, AlertCircle, Eye, CheckCircle2, TrendingUp } from 'lucide-react';
import { generateDSAQuestion } from '../dsaApi';

const CANONICAL_TOPICS = ['Arrays', 'Two Pointers', 'Trees', 'Dynamic Programming', 'Graphs'];

function toCanonicalTopic(value) {
  const v = (value || '').toLowerCase().trim();
  if (!v) return null;
  if (v.includes('array') || v.includes('hash')) return 'Arrays';
  if (v.includes('two pointer') || v.includes('pointer')) return 'Two Pointers';
  if (v.includes('tree') || v.includes('bst')) return 'Trees';
  if (v.includes('dynamic') || v.includes('dp')) return 'Dynamic Programming';
  if (v.includes('graph')) return 'Graphs';
  return null;
}

function parseProfileTopics(profile) {
  const fromSubjects = (profile?.target_subjects || '').split(',').map((item) => item.trim());
  const fromWeakAreas = (profile?.weak_areas || '').split(',').map((item) => item.trim());
  const merged = [...fromSubjects, ...fromWeakAreas]
    .map(toCanonicalTopic)
    .filter(Boolean);

  return Array.from(new Set(merged));
}

function buildQuestionTypes(topics, difficulty) {
  const map = {
    Arrays: difficulty === 'Easy' ? 'Two Sum variants' : 'Prefix/Suffix optimization',
    'Two Pointers': difficulty === 'Easy' ? 'Pair and window basics' : 'Sliding window optimization',
    Trees: difficulty === 'Easy' ? 'Traversal basics' : 'Tree recursion and LCA',
    'Dynamic Programming': difficulty === 'Hard' ? '2D state transitions' : '1D DP transitions',
    Graphs: difficulty === 'Hard' ? 'Shortest path and BFS/DFS' : 'Graph traversal basics',
  };

  return topics.map((topic) => map[topic]).filter(Boolean);
}

function buildRoadmap(profile, difficulty) {
  const baseByDifficulty = {
    Easy: ['Arrays', 'Two Pointers'],
    Medium: ['Trees', 'Two Pointers'],
    Hard: ['Graphs', 'Dynamic Programming'],
  };

  const base = baseByDifficulty[difficulty] || baseByDifficulty.Easy;
  const personalized = parseProfileTopics(profile);
  const allowedTopics = personalized.filter((topic) => base.includes(topic));
  const finalTopics = allowedTopics.length ? allowedTopics : base;

  const targetCompany = profile?.target_company || 'your target company';
  const targetGoal = profile?.goal || 'your placement goal';

  return {
    phase: difficulty === 'Easy' ? 'Foundation' : difficulty === 'Medium' ? 'Core Problem Solving' : 'Advanced Interviews',
    focus: finalTopics.join(', '),
    allowedTopics: finalTopics,
    questionTypes: buildQuestionTypes(finalTopics, difficulty || 'Easy'),
    reason: `Focused for ${targetCompany} and aligned with ${targetGoal}.`,
  };
}

export default function DSA({ profile, onProfileSaved }) {
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [question, setQuestion] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [solved, setSolved] = useState(false);

  const [userCode, setUserCode] = useState('');

  const roadmap = buildRoadmap(profile, difficulty || 'Easy');
  const allowedTopics = roadmap.allowedTopics || ['Arrays', 'Two Pointers'];
  const recommendations = parseProfileTopics(profile).length ? parseProfileTopics(profile) : CANONICAL_TOPICS;

  const handleDifficultyChange = (nextDifficulty) => {
    setDifficulty(nextDifficulty);

    const nextRoadmap = buildRoadmap(profile, nextDifficulty || 'Easy');
    const nextAllowedTopics = nextRoadmap.allowedTopics || [];

    if (topic && !nextAllowedTopics.includes(topic)) {
      setTopic(nextAllowedTopics[0] || '');
    }
  };

  const handleTopicChange = (nextTopic) => {
    if (nextTopic && !allowedTopics.includes(nextTopic)) {
      setTopic(allowedTopics[0] || '');
      return;
    }

    setTopic(nextTopic);
  };

  const handleGenerate = async () => {
    if (!topic || !difficulty) return;
    
    setLoading(true);
    setQuestion(null);
    setShowHint(false);
    setShowSolution(false);
    setSolved(false);
    setUserCode('');

    const result = await generateDSAQuestion({
      topic,
      difficulty,
      roadmapFocus: roadmap.focus,
      roadmapPhase: roadmap.phase,
      questionTypes: roadmap.questionTypes,
      roadmapReason: roadmap.reason,
      role: profile?.goal || '',
      targetCompany: profile?.target_company || '',
    });
    setQuestion(result);
    setLoading(false);
  };

  const handleMarkSolved = async () => {
    setSolved(true);
    setShowSolution(true);

    // Adaptation Engine: Update weak topics based on DSA practice
    // If the user needed a hint, we register this topic as a weak area
    if (showHint && profile && onProfileSaved && topic) {
      const existingWeakStr = profile.weak_areas || '';
      const existingWeak = existingWeakStr.split(',').map(s => s.trim()).filter(Boolean);
      
      if (!existingWeak.includes(topic)) {
        existingWeak.push(topic);
        try {
          const { upsertProfile } = await import('../api');
          const newProfile = { ...profile, weak_areas: existingWeak.join(', ') };
          const savedProfile = await upsertProfile(newProfile);
          if (savedProfile) onProfileSaved(savedProfile);
        } catch (err) {
          console.error("Failed to update weak areas:", err);
        }
      }
    }
  };

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px', height: '100%' }}>
      <div>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
          <h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>DSA Practice</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', background: 'rgba(59, 130, 246, 0.1)', color: '#3b82f6', padding: '6px 12px', borderRadius: '16px', fontSize: '13px', fontWeight: '600' }}>
            <TrendingUp size={16} /> 
            Focus: {(profile?.goal || 'Software Engineer').slice(0, 48)}
          </div>
        </div>
        <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>Generate customized Data Structures and Algorithms questions with Google Gemini.</p>
      </div>

      <div className="card" style={{ padding: '16px', background: 'var(--bg-main)', border: '1px solid var(--border-color)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <h4 style={{ fontSize: '14px', fontWeight: '600', color: 'var(--text-secondary)' }}>Priority Topics from your profile:</h4>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {recommendations.map(rec => (
            <button 
              key={rec}
              onClick={() => setTopic(rec)}
              style={{
                padding: '6px 12px', 
                borderRadius: '16px', 
                background: topic === rec ? 'var(--accent-primary)' : 'var(--bg-card)', 
                color: topic === rec ? 'white' : 'var(--text-primary)', 
                border: topic === rec ? 'none' : '1px solid var(--border-color)',
                fontSize: '13px',
                cursor: 'pointer',
                fontWeight: '500'
              }}
            >
              ★ {rec}
            </button>
          ))}
        </div>
      </div>

      <div className="card" style={{ padding: '16px', background: 'linear-gradient(135deg, rgba(59,130,246,0.08), rgba(16,185,129,0.08))', border: '1px solid rgba(59,130,246,0.15)', display: 'flex', flexDirection: 'column', gap: '10px' }}>
        <h4 style={{ fontSize: '14px', fontWeight: '700', color: 'var(--text-primary)', margin: 0 }}>Roadmap Module: {roadmap.phase}</h4>
        <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '13px', lineHeight: 1.6 }}>{roadmap.reason}</p>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          <span style={{ padding: '6px 12px', borderRadius: '999px', background: 'rgba(59,130,246,0.12)', color: '#3b82f6', fontSize: '12px', fontWeight: 700 }}>{roadmap.focus}</span>
          <span style={{ padding: '6px 12px', borderRadius: '999px', background: 'rgba(16,185,129,0.12)', color: '#10b981', fontSize: '12px', fontWeight: 700 }}>{difficulty || 'Easy'} track</span>
          {roadmap.questionTypes.map((item) => (
            <span key={item} style={{ padding: '6px 12px', borderRadius: '999px', background: 'var(--bg-card)', color: 'var(--text-primary)', fontSize: '12px', fontWeight: 600 }}>
              {item}
            </span>
          ))}
        </div>
      </div>

      <div className="card" style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div style={{ flex: 1, minWidth: '200px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '500' }}>Target Topic</label>
          <select value={topic} onChange={(e) => handleTopicChange(e.target.value)}>
            <option value="">Select Topic</option>
            {allowedTopics.includes('Arrays') && <option value="Arrays">Arrays & Hashing</option>}
            {allowedTopics.includes('Two Pointers') && <option value="Two Pointers">Two Pointers</option>}
            {allowedTopics.includes('Trees') && <option value="Trees">Trees</option>}
            {allowedTopics.includes('Dynamic Programming') && <option value="Dynamic Programming">Dynamic Programming</option>}
            {allowedTopics.includes('Graphs') && <option value="Graphs">Graphs</option>}
          </select>
        </div>
        <div style={{ flex: 1, minWidth: '200px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '500' }}>Difficulty Level</label>
          <select value={difficulty} onChange={(e) => handleDifficultyChange(e.target.value)}>
            <option value="">Select Difficulty</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
        </div>
        <button 
          className="btn btn-primary" 
          onClick={handleGenerate}
          disabled={loading || !topic || !difficulty}
          style={{ height: '44px' }}
        >
          {loading ? 'Generating...' : 'Generate New Question'}
        </button>
      </div>

      {question && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))', gap: '24px', alignItems: 'start' }}>
          {/* Left Column: Problem Statement */}
          <div className="card fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px' }}>
              <h2 style={{ fontSize: '20px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Code2 color="var(--accent-primary)" /> {question.title}
              </h2>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                <span style={{ padding: '5px 10px', borderRadius: '999px', background: 'rgba(59,130,246,0.1)', color: '#3b82f6', fontSize: '12px', fontWeight: 700 }}>{question.roadmapPhase || roadmap.phase}</span>
                <span style={{ padding: '5px 10px', borderRadius: '999px', background: 'rgba(16,185,129,0.1)', color: '#10b981', fontSize: '12px', fontWeight: 700 }}>{question.roadmapFocus || roadmap.focus}</span>
              </div>
            </div>
            
            <div style={{ padding: '16px', background: 'var(--bg-main)', borderRadius: '8px' }}>
              <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: '15px', lineHeight: '1.6' }}>
                {question.desc}
              </pre>
            </div>

            <div>
              <h4 style={{ fontWeight: '600', marginBottom: '8px' }}>Example:</h4>
              <div style={{ padding: '16px', background: 'var(--bg-main)', border: '1px solid var(--border-color)', borderRadius: '8px', fontSize: '14px', fontFamily: 'monospace' }}>
                <pre>{question.examples}</pre>
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {!showHint ? (
                <button 
                  onClick={() => setShowHint(true)} 
                  style={{ background: 'none', border: 'none', color: '#eab308', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: '600', alignSelf: 'flex-start' }}
                >
                  <AlertCircle size={18} /> Stuck? Show Hint
                </button>
              ) : (
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', padding: '16px', borderLeft: '4px solid #eab308', background: 'rgba(234, 179, 8, 0.05)', borderRadius: '4px' }}>
                  <AlertCircle color="#eab308" size={20} style={{ flexShrink: 0 }} />
                  <div>
                    <h5 style={{ fontWeight: '600', color: '#854d0e', marginBottom: '4px' }}>AI Hint</h5>
                    <p style={{ fontSize: '14px', color: 'var(--text-primary)' }}>{question.hint}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Column: Code Editor */}
          <div className="card fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h3 style={{ fontWeight: '600' }}>Your Workspace</h3>
              {solved && (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', color: '#10b981', fontWeight: '600', padding: '4px 12px', background: 'rgba(16,185,129,0.1)', borderRadius: 'var(--radius-md)', fontSize: '13px' }}>
                  <CheckCircle2 size={16} /> Submitted
                </span>
              )}
            </div>
            
            <textarea
              value={userCode}
              onChange={(e) => setUserCode(e.target.value)}
              placeholder="// Write your solution here..."
              style={{
                width: '100%',
                minHeight: '280px',
                background: '#1e1e1e',
                color: '#d4d4d4',
                fontFamily: 'monospace',
                fontSize: '14px',
                padding: '16px',
                borderRadius: '8px',
                border: '1px solid #333',
                resize: 'vertical',
                lineHeight: '1.5'
              }}
              disabled={solved}
            />

            {!solved && (
              <button 
                className="btn btn-primary" 
                onClick={handleMarkSolved}
                style={{ width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}
              >
                <Play size={18} /> Submit Code
              </button>
            )}

            {showSolution && (
              <div className="fade-in" style={{ marginTop: '16px', padding: '20px', background: 'var(--bg-main)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
                <h4 style={{ fontWeight: '600', marginBottom: '12px', color: 'var(--accent-primary)', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Eye size={16} /> Optimal AI Solution
                </h4>
                <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '12px' }}>Compare your approach with this optimal snippet:</p>
                <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'monospace', fontSize: '14px', lineHeight: '1.6', color: 'var(--text-primary)', background: '#1e1e1e', padding: '16px', borderRadius: '8px' }}>
                  {question.solution}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
