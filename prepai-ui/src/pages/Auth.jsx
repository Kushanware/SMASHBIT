import { useState } from 'react';
import { Mail, Lock, UserRound } from 'lucide-react';
import { mapAuthUser, signInWithEmail, signInWithGoogle, signUpWithEmail } from '../api';
import { isSupabaseConfigured } from '../supabaseClient';

export default function Auth({ onLogin }) {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const submit = async (e) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) return;

    if (!isSupabaseConfigured) {
      setError('Supabase is not configured. Add env keys to continue.');
      return;
    }

    setLoading(true);
    setError('');
    setMessage('');

    try {
      if (mode === 'signup') {
        const data = await signUpWithEmail({ email: email.trim(), password, name: name.trim() || 'Student' });

        if (!data.session) {
          setMessage('Signup successful. Check your email for verification link.');
          return;
        }

        onLogin(mapAuthUser(data.user));
        return;
      }

      const data = await signInWithEmail({ email: email.trim(), password });
      if (!data?.user) {
        throw new Error('Login succeeded but user session was not returned. Please try again.');
      }
      await onLogin(mapAuthUser(data.user));
    } catch (authError) {
      const message = authError?.message || 'Authentication failed.';
      if (message.toLowerCase().includes('invalid login credentials')) {
        setError('Invalid email or password.');
      } else if (message.toLowerCase().includes('email not confirmed')) {
        setError('Please verify your email first, then login.');
      } else {
        setError(message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    if (!isSupabaseConfigured) {
      setError('Supabase is not configured. Add env keys to continue.');
      return;
    }

    setLoading(true);
    setError('');
    setMessage('');

    try {
      await signInWithGoogle();
    } catch (authError) {
      setError(authError.message || 'Google login failed.');
      setLoading(false);
    }
  };

  return (
    <div className="auth-page fade-in">
      <div className="card auth-card">
        <h1>{mode === 'login' ? 'Login to PrepAI' : 'Create your PrepAI account'}</h1>
        <p>
          Continue your placement journey with resume guidance, mock interviews, and study plans.
        </p>

        <button
          type="button"
          className="btn btn-outline"
          style={{ width: '100%' }}
          onClick={handleGoogle}
          disabled={loading}
        >
          Continue with Google
        </button>

        <div className="auth-divider">or use email</div>

        <form onSubmit={submit} className="auth-form">
          {mode === 'signup' && (
            <label>
              Name
              <div className="input-with-icon">
                <UserRound size={16} />
                <input
                  type="text"
                  placeholder="Your name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  disabled={loading}
                />
              </div>
            </label>
          )}

          <label>
            Email
            <div className="input-with-icon">
              <Mail size={16} />
              <input
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
              />
            </div>
          </label>

          <label>
            Password
            <div className="input-with-icon">
              <Lock size={16} />
              <input
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading}
              />
            </div>
          </label>

          <button className="btn btn-primary" type="submit" style={{ width: '100%' }} disabled={loading}>
            {loading ? 'Please wait...' : mode === 'login' ? 'Login' : 'Create account'}
          </button>
        </form>

        {message && <p style={{ color: '#047857', fontSize: '13px' }}>{message}</p>}
        {error && <p style={{ color: '#b91c1c', fontSize: '13px' }}>{error}</p>}
        {!isSupabaseConfigured && (
          <p style={{ color: '#92400e', fontSize: '13px' }}>
            Missing VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY (or VITE_SUPABASE_PUBLISHABLE_KEY) in your environment.
          </p>
        )}

        <button
          type="button"
          className="auth-mode-toggle"
          onClick={() => setMode((prev) => (prev === 'login' ? 'signup' : 'login'))}
          disabled={loading}
        >
          {mode === 'login' ? 'Need an account? Sign up' : 'Already have an account? Login'}
        </button>
      </div>
    </div>
  );
}
