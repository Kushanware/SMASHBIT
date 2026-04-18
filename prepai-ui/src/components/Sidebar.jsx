import { 
  LayoutDashboard, 
  FileText, 
  MessageSquare, 
  Calendar, 
  BookOpen, 
  Code2, 
  UserRound,
  Menu,
  LineChart,
  FileArchive,
  Zap
} from 'lucide-react';

export default function Sidebar({ activeTab, setActiveTab, isOpen, setIsOpen, goalType }) {
  const allTabs = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, type: 'all' },
    { id: 'examplan', label: 'Exam Planner', icon: Calendar, type: 'exam' },
    { id: 'pyq', label: 'PYQ Analyzer', icon: FileArchive, type: 'exam' },
    { id: 'revision', label: 'Revision Mode', icon: Zap, type: 'exam' },
    { id: 'resume', label: 'Resume Review', icon: FileText, type: 'placement' },
    { id: 'interview', label: 'Mock Interview', icon: MessageSquare, type: 'placement' },
    { id: 'studyplan', label: 'Study Plan', icon: Calendar, type: 'placement' },
    { id: 'dsa', label: 'DSA Practice', icon: Code2, type: 'placement' },
    { id: 'notes', label: 'Notes Summarizer', icon: BookOpen, type: 'all' },
    { id: 'progress', label: 'Progress Tracker', icon: LineChart, type: 'all' },
    { id: 'profile', label: 'Profile', icon: UserRound, type: 'all' },
  ];

  const tabs = allTabs.filter(tab => 
    tab.type === 'all' || 
    goalType === 'both' || 
    tab.type === goalType
  );

  const isMobile = typeof window !== 'undefined' && window.innerWidth <= 768;

  return (
    <>
      {/* Mobile toggle button */}
      <button 
        className="mobile-toggle"
        onClick={() => setIsOpen(!isOpen)}
        style={{
          position: 'fixed',
          top: '16px',
          left: '16px',
          zIndex: 100,
          background: 'var(--bg-card)',
          border: '1px solid var(--border-color)',
          borderRadius: '8px',
          padding: '8px',
          cursor: 'pointer',
        }}
      >
        <Menu size={24} color="var(--text-primary)" />
      </button>

      <div style={{
        width: '260px',
        background: 'var(--bg-sidebar)',
        borderRight: '1px solid var(--border-color)',
        height: '100vh',
        position: 'fixed',
        left: 0,
        top: 0,
        transition: 'transform 0.3s ease',
        transform: isMobile && !isOpen ? 'translateX(-100%)' : 'translateX(0)',
        zIndex: 90,
        display: 'flex',
        flexDirection: 'column'
      }}>
        <div style={{
          padding: '24px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px',
          borderBottom: '1px solid var(--border-color)'
        }}>
          <div style={{
            width: '32px',
            height: '32px',
            borderRadius: '8px',
            background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: 'white',
            fontWeight: 'bold',
            fontSize: '18px'
          }}>P</div>
          <h2 style={{ fontSize: '20px', fontWeight: 'bold', margin: 0, color: 'var(--text-primary)' }}>PrepAI</h2>
        </div>

        <div style={{ padding: '16px 12px', display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  if (isMobile) setIsOpen(false);
                }}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '12px',
                  padding: '12px 16px',
                  borderRadius: 'var(--radius-md)',
                  background: isActive ? 'var(--accent-primary)' : 'transparent',
                  color: isActive ? 'white' : 'var(--text-secondary)',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: isActive ? '600' : '500',
                  transition: 'all 0.2s',
                  textAlign: 'left'
                }}
                onMouseEnter={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.background = 'var(--bg-main)';
                    e.currentTarget.style.color = 'var(--text-primary)';
                  }
                }}
                onMouseLeave={(e) => {
                  if (!isActive) {
                    e.currentTarget.style.background = 'transparent';
                    e.currentTarget.style.color = 'var(--text-secondary)';
                  }
                }}
              >
                <Icon size={20} />
                {tab.label}
              </button>
            )
          })}
        </div>
      </div>
    </>
  );
}
