import { useState } from 'react';
import { Copy, FileText, CheckCircle2 } from 'lucide-react';

export default function Notes() {
  const [text, setText] = useState('');
  const [summary, setSummary] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleSummarize = () => {
    if (!text.trim()) return;
    setLoading(true);
    // Simulate API Call
    setTimeout(() => {
      setLoading(false);
      setSummary("• Gemini helps students prepare for interviews.\n• The platform provides resume analysis, mock interviews, and study plans.\n• AI-generated summaries save time reading long texts.\n• DSA practice modules improve problem-solving skills.");
    }, 1500);
  };

  const handleCopy = () => {
    navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px', height: '100%' }}>
      <div>
        <h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>Notes Summarizer</h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>Paste long texts, lecture transcripts, or articles. Gemini will summarize them for quick revision.</p>
      </div>

      <div style={{ display: 'flex', gap: '24px', flex: 1, minHeight: '400px' }}>
        <div className="card" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: '600' }}>
            <FileText size={20} color="var(--text-secondary)" /> Source Text
          </div>
          <textarea 
            placeholder="Paste your text here..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            style={{ flex: 1, resize: 'none', border: '1px solid var(--border-color)', borderRadius: '8px', padding: '16px', fontSize: '14px', lineHeight: '1.6' }}
          />
          <button 
            className="btn btn-primary" 
            onClick={handleSummarize}
            disabled={loading || !text.trim()}
          >
            {loading ? 'Summarizing...' : 'Summarize Text'}
          </button>
        </div>

        <div className="card" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '16px', background: 'var(--bg-main)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: '600' }}>
              <FileText size={20} color="var(--accent-primary)" /> Summary Output
            </div>
            {summary && (
              <button 
                className="btn-outline" 
                onClick={handleCopy}
                style={{ padding: '6px 12px', fontSize: '12px', display: 'flex', alignItems: 'center', gap: '4px', border: 'none' }}
              >
                {copied ? <CheckCircle2 size={16} color="var(--accent-primary)" /> : <Copy size={16} />}
                {copied ? 'Copied' : 'Copy'}
              </button>
            )}
          </div>
          <div style={{ flex: 1, padding: '16px', background: 'var(--bg-card)', borderRadius: '8px', border: '1px solid var(--border-color)', overflowY: 'auto' }}>
            {summary ? (
              <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: '14px', lineHeight: '1.6', color: 'var(--text-primary)' }}>
                {summary}
              </pre>
            ) : (
              <p style={{ color: 'var(--text-secondary)', textAlign: 'center', marginTop: '40px' }}>Your summary will appear here.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
