import { useState } from 'react';
import { Play, Code2, AlertCircle } from 'lucide-react';

export default function DSA() {
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('');
  const [question, setQuestion] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleGenerate = () => {
    if (!topic || !difficulty) return;
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      setQuestion({
        title: `Two Sum (${topic} - ${difficulty})`,
        desc: "Given an array of integers nums and an integer target, return indices of the two numbers such that they add up to target.\n\nYou may assume that each input would have exactly one solution, and you may not use the same element twice.",
        examples: "Input: nums = [2,7,11,15], target = 9\nOutput: [0,1]\nExplanation: Because nums[0] + nums[1] == 9, we return [0, 1].",
        hint: "A brute force solution takes O(n^2) time. Can you do it in O(n) using a Hash Table?"
      });
    }, 1200);
  };

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px', maxWidth: '900px' }}>
      <div>
        <h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>DSA Practice</h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>Generate customized Data Structures and Algorithms questions with Gemini.</p>
      </div>

      <div className="card" style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div style={{ flex: 1, minWidth: '200px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '500' }}>Target Topic</label>
          <select value={topic} onChange={(e) => setTopic(e.target.value)}>
            <option value="">Select Topic</option>
            <option value="Arrays">Arrays & Hashing</option>
            <option value="Two Pointers">Two Pointers</option>
            <option value="Trees">Trees</option>
            <option value="Dynamic Programming">Dynamic Programming</option>
            <option value="Graphs">Graphs</option>
          </select>
        </div>
        <div style={{ flex: 1, minWidth: '200px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontSize: '14px', fontWeight: '500' }}>Difficulty Level</label>
          <select value={difficulty} onChange={(e) => setDifficulty(e.target.value)}>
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
          {loading ? 'Generating...' : 'Generate Question'}
        </button>
      </div>

      {question && (
        <div className="card fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <h2 style={{ fontSize: '20px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Code2 color="var(--accent-primary)" /> {question.title}
            </h2>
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

          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', padding: '16px', borderLeft: '4px solid #eab308', background: 'rgba(234, 179, 8, 0.05)', borderRadius: '4px' }}>
            <AlertCircle color="#eab308" size={20} style={{ flexShrink: 0 }} />
            <div>
              <h5 style={{ fontWeight: '600', color: '#854d0e', marginBottom: '4px' }}>AI Hint</h5>
              <p style={{ fontSize: '14px', color: 'var(--text-primary)' }}>{question.hint}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
