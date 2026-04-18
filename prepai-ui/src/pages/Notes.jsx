// src/pages/Notes.jsx - Notes Summarizer Page

import { useState } from 'react';
import { Copy, Download, Loader } from 'lucide-react';
import { summarizeNotes } from '../api.extended';
import '../styles/forms.css';

export default function Notes({ user }) {
  const [mode, setMode] = useState('paste');
  const [notesText, setNotesText] = useState('');
  const [subject, setSubject] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  const handleSummarize = async () => {
    if (!subject.trim() || !notesText.trim()) {
      setError('Please enter subject and notes text');
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const summary = await summarizeNotes({
        userId: user?.id,
        subject: subject.trim(),
        text: notesText.trim(),
      });

      setResult({
        subject: summary.subject,
        originalLength: notesText.length,
        summary: summary.summary,
        keyPoints: summary.key_points || [],
        formulas: summary.formulas || [],
        likelyQuestions: summary.likely_questions || [],
      });
    } catch (err) {
      console.error('Error summarizing notes:', err);
      setError('Failed to summarize notes. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCopyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    alert('Copied to clipboard!');
  };

  return (
    <div className="page-container">
      <div className="page-header">
        <h1>📝 Notes Summarizer</h1>
        <p>Quick revision tool for exams and placements</p>
      </div>

      <div className="page-content">
        {/* Mode Selection */}
        <div className="card mb-20">
          <div className="mode-selector">
            <button
              className={`mode-btn ${mode === 'paste' ? 'active' : ''}`}
              onClick={() => setMode('paste')}
            >
              Paste Text
            </button>
            <button
              className={`mode-btn ${mode === 'upload' ? 'active' : ''}`}
              onClick={() => setMode('upload')}
            >
              Upload File
            </button>
          </div>
        </div>

        {error && (
          <div className="alert alert-danger mb-20">
            <p>{error}</p>
          </div>
        )}

        {/* Input Section */}
        {!result && (
          <div className="card">
            <h2 className="card-title">📘 Input Your Notes</h2>

            <div className="form-group">
              <label>Subject / Topic</label>
              <input
                type="text"
                placeholder="e.g., Data Structures, Organic Chemistry, OS Concepts"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
              />
            </div>

            {mode === 'paste' ? (
              <div className="form-group">
                <label>Paste Your Notes</label>
                <textarea
                  placeholder="Paste your class notes, lecture material, or any text you want to summarize..."
                  value={notesText}
                  onChange={(e) => setNotesText(e.target.value)}
                />
                <p className="form-help">
                  {notesText.length} characters
                </p>
              </div>
            ) : (
              <div className="form-group">
                <label>Upload Text File</label>
                <input
                  type="file"
                  accept=".txt"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = (event) => {
                        setNotesText(event.target?.result || '');
                      };
                      reader.readAsText(file);
                    }
                  }}
                />
              </div>
            )}

            <button
              className="btn btn-primary btn-block"
              onClick={handleSummarize}
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader size={18} className="spin" />
                  Summarizing...
                </>
              ) : (
                'Summarize Notes'
              )}
            </button>
          </div>
        )}

        {/* Results Section */}
        {result && (
          <div className="space-y-4">
            {/* Summary */}
            <div className="card">
              <div className="flex-between mb-10">
                <h2 className="card-title">Summary</h2>
                <button
                  className="btn btn-sm btn-secondary"
                  onClick={() => handleCopyToClipboard(result.summary)}
                >
                  <Copy size={14} /> Copy
                </button>
              </div>
              <p className="result-text">{result.summary}</p>
            </div>

            {/* Key Points */}
            {result.keyPoints.length > 0 && (
              <div className="card">
                <h3 className="card-title">🔑 Key Points</h3>
                <ul className="points-list">
                  {result.keyPoints.map((point, idx) => (
                    <li key={idx}>{point}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Formulas */}
            {result.formulas.length > 0 && (
              <div className="card">
                <h3 className="card-title">📐 Important Formulas</h3>
                <ul className="points-list">
                  {result.formulas.map((formula, idx) => (
                    <li key={idx} className="formula-item">
                      {formula}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Likely Questions */}
            {result.likelyQuestions.length > 0 && (
              <div className="card">
                <h3 className="card-title">❓ Likely Exam Questions</h3>
                <ul className="questions-list">
                  {result.likelyQuestions.map((question, idx) => (
                    <li key={idx} className="question-item">
                      {question}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Actions */}
            <div className="card button-group">
              <button className="btn btn-secondary" onClick={() => {
                setResult(null);
                setNotesText('');
                setSubject('');
              }}>
                ← Summarize Another
              </button>
              <button
                className="btn btn-primary"
                onClick={() => {
                  const content = `
NOTES SUMMARY - ${result.subject}
=====================================

SUMMARY:
${result.summary}

KEY POINTS:
${result.keyPoints.map((p, i) => `${i + 1}. ${p}`).join('\n')}

FORMULAS:
${result.formulas.join('\n')}

LIKELY QUESTIONS:
${result.likelyQuestions.map((q, i) => `${i + 1}. ${q}`).join('\n')}
                  `;
                  const blob = new Blob([content], { type: 'text/plain' });
                  const url = URL.createObjectURL(blob);
                  const a = document.createElement('a');
                  a.href = url;
                  a.download = `${result.subject}-summary.txt`;
                  a.click();
                }}
              >
                <Download size={16} /> Export Summary
              </button>
            </div>
          </div>
        )}
      </div>

      <style>{`
        .mode-selector {
          display: flex;
          gap: 12px;
        }

        .mode-btn {
          flex: 1;
          padding: 12px;
          border: 2px solid var(--border-light);
          background: white;
          border-radius: 6px;
          cursor: pointer;
          font-weight: 600;
          transition: all 0.3s;
        }

        .mode-btn.active {
          border-color: var(--primary);
          background: #e3f2fd;
          color: var(--primary);
        }

        .result-text {
          color: var(--text-dark);
          line-height: 1.8;
          font-size: 14px;
        }

        .points-list {
          list-style: none;
          padding: 0;
        }

        .points-list li {
          padding: 12px 0;
          border-bottom: 1px solid var(--border-light);
          font-size: 14px;
        }

        .points-list li:last-child {
          border-bottom: none;
        }

        .formula-item {
          background: #f8f9fa;
          padding: 12px;
          border-radius: 4px;
          margin-bottom: 8px;
          font-family: monospace;
          border: none !important;
        }

        .questions-list {
          list-style: decimal;
          padding-left: 24px;
        }

        .question-item {
          padding: 8px 0;
          color: var(--text-dark);
          font-size: 14px;
          border: none !important;
        }

        .space-y-4 > * + * {
          margin-top: 16px;
        }

        .flex-between {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .mb-10 { margin-bottom: 10px; }
        .mb-20 { margin-bottom: 20px; }

        .spin {
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
