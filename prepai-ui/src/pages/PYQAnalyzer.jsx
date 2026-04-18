import { useState } from 'react';
import { FileArchive, UploadCloud, FileText, CheckCircle2 } from 'lucide-react';

export default function PYQAnalyzer() {
  const [file, setFile] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [results, setResults] = useState(null);

  const handleUpload = (e) => {
    e.preventDefault();
    if (!file) return;
    
    setAnalyzing(true);
    // Simulate AI processing
    setTimeout(() => {
      setAnalyzing(false);
      setResults({
        repeatedTopics: ['Database Normalization (5x)', 'Binary Tree Traversal (3x)', 'OS Scheduling Algos (4x)'],
        importantUnits: ['Unit 3: Data Structures', 'Unit 5: Operating System Concepts'],
        probabilityChapters: ['High Probability: SQL Queries', 'Medium Probability: Graph Algorithms']
      });
    }, 2000);
  };

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div>
        <h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>PYQ Analyzer</h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>
          Upload previous year question papers to discover repeated topics and probability patterns.
        </p>
      </div>

      <div className="card" style={{ maxWidth: '600px' }}>
        <h3 style={{ fontWeight: '600', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
          <FileArchive size={20} color="var(--accent-primary)" />
          Upload Question Paper
        </h3>
        
        <form onSubmit={handleUpload} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div 
            style={{ 
              border: '2px dashed var(--border-color)', 
              borderRadius: 'var(--radius-md)', 
              padding: '40px 20px', 
              textAlign: 'center',
              backgroundColor: 'var(--bg-main)',
              cursor: 'pointer'
            }}
            onClick={() => document.getElementById('pyq-upload').click()}
          >
            <UploadCloud size={40} color="var(--text-secondary)" style={{ margin: '0 auto 12px' }} />
            <p style={{ fontWeight: '500' }}>{file ? file.name : 'Click to upload PDF or image'}</p>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', marginTop: '4px' }}>Max size 10MB</p>
            <input 
              id="pyq-upload" 
              type="file" 
              accept=".pdf,.png,.jpg" 
              style={{ display: 'none' }} 
              onChange={(e) => setFile(e.target.files[0])}
            />
          </div>

          <button 
            type="submit" 
            className="btn btn-primary" 
            disabled={!file || analyzing}
            style={{ width: '100%', justifyContent: 'center' }}
          >
            {analyzing ? 'Analyzing Paper with AI...' : 'Analyze Previous Year Paper'}
          </button>
        </form>
      </div>

      {results && (
        <div className="fade-in" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '20px' }}>
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h4 style={{ fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--accent-primary)' }}>
              <FileText size={18} /> Most Repeated Topics
            </h4>
            <ul style={{ paddingLeft: '20px', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
              {results.repeatedTopics.map((topic, i) => <li key={i}>{topic}</li>)}
            </ul>
          </div>
          
          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h4 style={{ fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px', color: '#fbbf24' }}>
              <CheckCircle2 size={18} /> Important Units
            </h4>
            <ul style={{ paddingLeft: '20px', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
              {results.importantUnits.map((unit, i) => <li key={i}>{unit}</li>)}
            </ul>
          </div>

          <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <h4 style={{ fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px', color: '#ec4899' }}>
              <CheckCircle2 size={18} /> Prediction Patterns
            </h4>
            <ul style={{ paddingLeft: '20px', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
              {results.probabilityChapters.map((chap, i) => <li key={i}>{chap}</li>)}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
