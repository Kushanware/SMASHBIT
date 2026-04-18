import { Zap, BookOpen, Hash, Brain } from 'lucide-react';

export default function Revision() {
  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: 'bold', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Zap color="#eab308" /> 1-Day Before Revision Mode
          </h1>
          <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>
            Panic mode activated. Here are the absolute essentials you must know for tomorrow's exam.
          </p>
        </div>
        <button className="btn btn-primary" style={{ background: '#eab308', color: '#000' }}>
          Generate Quick Sheet
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
        
        {/* Top 20 Questions */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h3 style={{ fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Hash size={20} color="var(--accent-primary)" /> Top 20 Questions
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Based on PYQ analysis and syllabus weightage.</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {[
              "Explain ACID properties with real world examples.",
              "Difference between Preemptive and Non-Preemptive scheduling.",
              "Write an algorithm for QuickSort and analyze its time complexity."
            ].map((q, i) => (
              <div key={i} style={{ background: 'var(--bg-main)', padding: '12px', borderRadius: '8px', fontSize: '14px' }}>
                <span style={{ fontWeight: '600', marginRight: '8px', color: 'var(--text-secondary)' }}>Q{i+1}.</span>
                {q}
              </div>
            ))}
          </div>
          <button className="btn btn-outline" style={{ marginTop: 'auto', alignSelf: 'flex-start' }}>View All 20 Questions</button>
        </div>

        {/* Quick Notes & Formulas */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <h3 style={{ fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <BookOpen size={20} color="#3b82f6" /> Quick Notes & Formulas
          </h3>
          <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>Scanned summaries of your longest chapters.</p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ background: 'var(--bg-main)', padding: '12px', borderRadius: '8px' }}>
              <h4 style={{ fontSize: '14px', fontWeight: '600', marginBottom: '6px' }}>OS: Deadlock Conditions</h4>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>1. Mutual Exclusion<br/>2. Hold and Wait<br/>3. No preemption<br/>4. Circular Wait</p>
            </div>
            <div style={{ background: 'var(--bg-main)', padding: '12px', borderRadius: '8px' }}>
              <h4 style={{ fontSize: '14px', fontWeight: '600', marginBottom: '6px' }}>DBMS: Normal Forms</h4>
              <p style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>1NF: Atomic values<br/>2NF: 1NF + No partial dependency<br/>3NF: 2NF + No transitive dependency</p>
            </div>
          </div>
        </div>

        {/* Memory Flash */}
        <div className="card" style={{ display: 'flex', flexDirection: 'column', gap: '16px', background: 'linear-gradient(145deg, var(--bg-card), var(--bg-main))' }}>
          <h3 style={{ fontWeight: '600', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Brain size={20} color="#8b5cf6" /> Memory Flash Test
          </h3>
          <p style={{ fontSize: '14px', color: 'var(--text-secondary)', lineHeight: '1.6' }}>
            Test your active recall for the most important formulas and definitions.
          </p>
          <div style={{ alignSelf: 'center', margin: '20px 0', padding: '30px', background: 'var(--bg-sidebar)', borderRadius: '12px', border: '1px solid var(--border-color)', textAlign: 'center', width: '100%' }}>
            <p style={{ fontWeight: '500', fontSize: '16px' }}>What is the time complexity of Merge Sort?</p>
            <button className="btn btn-outline" style={{ marginTop: '16px' }}>Tap to Reveal</button>
          </div>
        </div>

      </div>
    </div>
  );
}
