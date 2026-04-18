import { useState, useRef, useEffect } from 'react';
import { Send, Bot, User, Shield } from 'lucide-react';
import { replyInterview, startInterview, checkDailyQuota, DAILY_LIMITS } from '../api';

function QuotaBadge({ feature, used, limit, label }) {
  const remaining = limit - used;
  const isLow = remaining <= 1;
  const isExhausted = remaining <= 0;

  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 6,
      padding: '4px 12px', borderRadius: 8,
      background: isExhausted ? 'rgba(239,68,68,0.08)' : isLow ? 'rgba(245,158,11,0.08)' : 'rgba(16,185,129,0.08)',
      border: `1px solid ${isExhausted ? 'rgba(239,68,68,0.2)' : isLow ? 'rgba(245,158,11,0.2)' : 'rgba(16,185,129,0.2)'}`,
      fontSize: 11, fontWeight: 600,
      color: isExhausted ? '#ef4444' : isLow ? '#f59e0b' : '#10b981'
    }}>
      <Shield size={11} />
      {remaining}/{limit} {label}
    </span>
  );
}

export default function MockInterview({ userId }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [interviewType, setInterviewType] = useState('technical');
  const [sessionId, setSessionId] = useState(null);
  const [error, setError] = useState('');
  const [startQuota, setStartQuota] = useState({ allowed: true, used: 0, limit: DAILY_LIMITS['interview-start'] });
  const [replyQuota, setReplyQuota] = useState({ allowed: true, used: 0, limit: DAILY_LIMITS['interview-reply'] });
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

  // Load quotas on mount
  useEffect(() => {
    if (!userId) return;
    const loadQuotas = async () => {
      try {
        const [sq, rq] = await Promise.all([
          checkDailyQuota(userId, 'interview-start'),
          checkDailyQuota(userId, 'interview-reply'),
        ]);
        setStartQuota(sq);
        setReplyQuota(rq);
      } catch { /* silent */ }
    };
    loadQuotas();
  }, [userId]);

  const startSession = async () => {
    if (!userId) {
      setError('Please login first.');
      return;
    }

    setIsTyping(true);
    setError('');

    try {
      const data = await startInterview({ userId, type: interviewType });
      setSessionId(data?.sessionId || 'demo-session');
      setMessages([
        {
          role: 'ai',
          text: data?.question || `Welcome to your ${interviewType} interview. Tell me about yourself in under 90 seconds.`,
        },
      ]);

      // Refresh quotas
      const [sq, rq] = await Promise.all([
        checkDailyQuota(userId, 'interview-start'),
        checkDailyQuota(userId, 'interview-reply'),
      ]);
      setStartQuota(sq);
      setReplyQuota(rq);
    } catch (err) {
      const msg = err?.message || '';
      if (msg.startsWith('QUOTA_EXCEEDED:')) {
        setError(msg.replace('QUOTA_EXCEEDED:', ''));
        const sq = await checkDailyQuota(userId, 'interview-start');
        setStartQuota(sq);
      } else {
        setSessionId('demo-session');
        setMessages([
          {
            role: 'ai',
            text: `Welcome to your ${interviewType} interview. Tell me about yourself in under 90 seconds.`,
          },
        ]);
        setError('Backend unavailable. Running in demo mode.');
      }
    } finally {
      setIsTyping(false);
    }
  };

  const handleSend = async () => {
    if (!userId) {
      setError('Please login first.');
      return;
    }

    if (!input.trim()) return;
    
    const userReply = input;
    setMessages(prev => [...prev, { role: 'user', text: userReply }]);
    setInput('');
    setIsTyping(true);

    try {
      const data = await replyInterview({
        userId,
        sessionId: sessionId || 'demo-session',
        answer: userReply,
      });

      setMessages(prev => [...prev, {
        role: 'ai',
        text: data?.question || 'Great response. Let us proceed to the next technical aspect.',
        feedback: data?.feedback,
        score: data?.score
      }]);

      // Refresh reply quota
      const rq = await checkDailyQuota(userId, 'interview-reply');
      setReplyQuota(rq);
    } catch (err) {
      const msg = err?.message || '';
      if (msg.startsWith('QUOTA_EXCEEDED:')) {
        setMessages(prev => [...prev, {
          role: 'ai',
          text: '⚠️ You\'ve reached your daily reply limit. Your session progress is saved — continue tomorrow!',
        }]);
        const rq = await checkDailyQuota(userId, 'interview-reply');
        setReplyQuota(rq);
      } else {
        setMessages(prev => [...prev, {
          role: 'ai',
          text: 'That is a strong answer. How do you handle difficult debugging scenarios under time pressure?',
          feedback: 'Excellent response framing. Missing some quantifiable impact.',
          score: 7
        }]);
      }
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '16px' }}>
      <div>
        <h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>Mock Interview</h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>Practice answering interview questions with AI in real-time.</p>
      </div>

      <div className="card" style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
        <select value={interviewType} onChange={(e) => setInterviewType(e.target.value)} style={{ maxWidth: '240px' }}>
          <option value="hr">HR Interview</option>
          <option value="technical">Technical Interview</option>
          <option value="role-based">Role Based Interview</option>
        </select>
        <button className="btn btn-primary" onClick={startSession} disabled={isTyping || !startQuota.allowed}>
          {!startQuota.allowed ? 'Limit Reached' : 'Start Interview'}
        </button>
        <QuotaBadge feature="interview-start" used={startQuota.used} limit={startQuota.limit} label="sessions" />
        {messages.length > 0 && (
          <QuotaBadge feature="interview-reply" used={replyQuota.used} limit={replyQuota.limit} label="replies" />
        )}
        {error && <span style={{ color: '#b45309', fontSize: '13px' }}>{error}</span>}
      </div>

      <div className="card" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: 0 }}>
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {!messages.length && (
            <p style={{ color: 'var(--text-secondary)', textAlign: 'center', marginTop: '8px' }}>
              Choose interview type and click Start Interview to begin.
            </p>
          )}
          {messages.map((msg, idx) => (
            <div key={idx} style={{ 
              display: 'flex', 
              alignItems: 'flex-start', 
              gap: '12px',
              alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
              flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
              maxWidth: '80%'
            }}>
              <div style={{
                width: '32px', height: '32px', borderRadius: '50%',
                background: msg.role === 'user' ? 'var(--accent-primary)' : 'var(--bg-main)',
                border: msg.role === 'ai' ? '1px solid var(--border-color)' : 'none',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: msg.role === 'user' ? 'white' : 'var(--text-primary)',
                flexShrink: 0
              }}>
                {msg.role === 'user' ? <User size={16} /> : <Bot size={16} />}
              </div>
              <div style={{
                background: msg.role === 'user' ? 'var(--accent-primary)' : 'var(--bg-main)',
                color: msg.role === 'user' ? 'white' : 'var(--text-primary)',
                padding: '12px 16px',
                borderRadius: '16px',
                borderTopRightRadius: msg.role === 'user' ? '4px' : '16px',
                borderTopLeftRadius: msg.role === 'ai' ? '4px' : '16px',
                fontSize: '15px',
                lineHeight: '1.5',
                border: msg.role === 'ai' ? '1px solid var(--border-color)' : 'none'
              }}>
                {msg.role === 'ai' && msg.feedback && (
                  <div style={{
                    background: 'var(--bg-card)',
                    borderLeft: '4px solid var(--accent-primary)',
                    padding: '12px',
                    borderRadius: '4px',
                    marginBottom: '12px',
                    fontSize: '14px',
                    color: 'var(--text-primary)'
                  }}>
                    <div style={{ fontWeight: '600', color: 'var(--accent-primary)', marginBottom: '4px', display: 'flex', justifyContent: 'space-between' }}>
                      <span>Coach Feedback</span>
                      {msg.score !== undefined && <span style={{ opacity: 0.9 }}>Score: {msg.score}/10</span>}
                    </div>
                    {msg.feedback}
                  </div>
                )}
                {msg.text}
              </div>
            </div>
          ))}
          {isTyping && (
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', alignSelf: 'flex-start' }}>
              <div style={{
                width: '32px', height: '32px', borderRadius: '50%', background: 'var(--bg-main)', border: '1px solid var(--border-color)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-primary)'
              }}>
                <Bot size={16} />
              </div>
              <div style={{
                background: 'var(--bg-main)', padding: '12px 16px', borderRadius: '16px', borderTopLeftRadius: '4px', border: '1px solid var(--border-color)',
                color: 'var(--text-secondary)', fontSize: '14px', display: 'flex', gap: '4px'
              }}>
                Typing...
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div style={{ padding: '16px', borderTop: '1px solid var(--border-color)', background: 'var(--bg-card)' }}>
          <form 
            onSubmit={(e) => { e.preventDefault(); handleSend(); }}
            style={{ display: 'flex', gap: '12px' }}
          >
            <input 
              type="text" 
              placeholder={!replyQuota.allowed ? "Daily reply limit reached — continue tomorrow" : "Type your answer here..."} 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              disabled={!replyQuota.allowed}
              style={{ flex: 1, borderRadius: '24px', padding: '12px 20px' }}
            />
            <button 
              type="submit" 
              className="btn btn-primary" 
              style={{ borderRadius: '50%', width: '48px', height: '48px', padding: 0 }}
              disabled={!input.trim() || isTyping || !messages.length || !replyQuota.allowed}
            >
              <Send size={20} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
