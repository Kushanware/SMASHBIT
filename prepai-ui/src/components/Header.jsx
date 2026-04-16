import { Moon, Sun, Bell, User } from 'lucide-react';

export default function Header({ isDarkMode, toggleDarkMode, user, onOpenProfile, onLogout }) {
  return (
    <header style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'flex-end',
      padding: '16px 24px',
      background: 'var(--bg-card)',
      borderBottom: '1px solid var(--border-color)',
      position: 'sticky',
      top: 0,
      zIndex: 50
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
        <button 
          onClick={toggleDarkMode}
          className="btn-outline"
          style={{ padding: '8px', borderRadius: '50%', border: 'none' }}
          title="Toggle Dark Mode"
        >
          {isDarkMode ? <Sun size={20} color="var(--text-primary)" /> : <Moon size={20} color="var(--text-primary)" />}
        </button>
        
        <button className="btn-outline" style={{ padding: '8px', borderRadius: '50%', border: 'none' }}>
          <Bell size={20} color="var(--text-primary)" />
        </button>

        <button className="btn-outline" onClick={onOpenProfile} style={{ border: 'none' }}>
          {user?.name || 'Student'}
        </button>
        
        <div style={{
          width: '36px',
          height: '36px',
          borderRadius: '50%',
          background: 'var(--accent-primary)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          cursor: 'pointer'
        }}>
          <User size={18} />
        </div>

        <button className="btn-outline" onClick={onLogout} style={{ border: 'none' }}>
          Logout
        </button>
      </div>
    </header>
  );
}
