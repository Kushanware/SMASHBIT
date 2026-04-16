import { useState, useRef, useEffect } from 'react';
import { Send, Bot, User } from 'lucide-react';
import { replyInterview, startInterview } from '../api';

export default function MockInterview({ userId }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [interviewType, setInterviewType] = useState('technical');
  const [sessionId, setSessionId] = useState(null);
  const [error, setError] = useState('');
  const messagesEndRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isTyping]);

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
    } catch {
      setSessionId('demo-session');
      setMessages([
        {
          role: 'ai',
          text: `Welcome to your ${interviewType} interview. Tell me about yourself in under 90 seconds.`,
        },
      ]);
      setError('Backend unavailable. Running in demo mode.');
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
        sessionId: sessionId || 'demo-session',
        answer: userReply,
      });

      setMessages(prev => [...prev, {
        role: 'ai',
        text: data?.question || data?.feedback || 'Great response. What is one project where you made a measurable impact?',
      }]);
    } catch {
      setMessages(prev => [...prev, {
        role: 'ai',
        text: 'That is a strong answer. How do you handle difficult debugging scenarios under time pressure?',
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <div className="fade-in" style={{ display: 'flex', flexDirection: 'column', height: '100%', gap: '16px' }}>
      <div>
        <h1 style={{ fontSize: '24px', fontWeight: 'bold' }}>Mock Interview</h1>
        <p style={{ color: 'var(--text-secondary)', marginTop: '8px' }}>Practice answering interview questions with Gemini AI in real-time.</p>
      </div>

      <div className="card" style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
        <select value={interviewType} onChange={(e) => setInterviewType(e.target.value)} style={{ maxWidth: '240px' }}>
          <option value="hr">HR Interview</option>
          <option value="technical">Technical Interview</option>
          <option value="role-based">Role Based Interview</option>
        </select>
        <button className="btn btn-primary" onClick={startSession} disabled={isTyping}>
          Start Interview
        </button>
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
              placeholder="Type your answer here..." 
              value={input}
              onChange={(e) => setInput(e.target.value)}
              style={{ flex: 1, borderRadius: '24px', padding: '12px 20px' }}
            />
            <button 
              type="submit" 
              className="btn btn-primary" 
              style={{ borderRadius: '50%', width: '48px', height: '48px', padding: 0 }}
              disabled={!input.trim() || isTyping || !messages.length}
            >
              <Send size={20} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
