import { useState, useEffect, useCallback } from 'react';
import './App.css';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Landing from './pages/Landing';
import Auth from './pages/Auth';
import Dashboard from './pages/Dashboard';
import Onboarding from './pages/Onboarding';
import ResumeAnalyzer from './pages/ResumeAnalyzer';
import MockInterview from './pages/MockInterview';
import StudyPlan from './pages/StudyPlan';
import Notes from './pages/Notes';
import DSA from './pages/DSA';
import Profile from './pages/Profile';
import { getCurrentSession, getProfile, mapAuthUser, onAuthStateChange, signOutUser, upsertProfile } from './api';
import { isSupabaseConfigured } from './supabaseClient';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [appView, setAppView] = useState('landing');
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    // initialize theme
    const theme = localStorage.getItem('theme');
    if (theme === 'dark') {
      setIsDarkMode(true);
      document.body.setAttribute('data-theme', 'dark');
    }
  }, []);

  const syncUserProfile = useCallback(async (authUser) => {
    // First, try to fetch existing profile without modifying it
    let currentProfile = await getProfile(authUser.id);

    // If profile doesn't exist, create a minimal one
    if (!currentProfile) {
      const baseProfile = {
        id: authUser.id,
        full_name: authUser.name,
        email: authUser.email,
      };
      await upsertProfile(baseProfile);
      currentProfile = await getProfile(authUser.id);
    }

    setProfile(currentProfile);
    setUser(authUser);

    if (profileNeedsOnboarding(currentProfile)) {
      setAppView('onboarding');
    } else {
      setAppView('app');
    }
  }, []);

  const profileNeedsOnboarding = (data) => {
    // If onboarding_completed is explicitly true, trust it
    if (data?.onboarding_completed === true) {
      return false;
    }
    // Otherwise, require onboarding if no profile exists or not completed
    return !data || !data.onboarding_completed;
  };

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setAppView('auth');
      return;
    }

    let isMounted = true;

    const initAuth = async () => {
      try {
        const session = await getCurrentSession();

        if (!isMounted) return;

        if (session?.user) {
          const mappedUser = mapAuthUser(session.user);
          await syncUserProfile(mappedUser);
        }
      } finally {
        if (isMounted) setAuthReady(true);
      }
    };

    initAuth();

    const { data: authListener } = onAuthStateChange(async (session) => {
      try {
        if (session?.user) {
          const mappedUser = mapAuthUser(session.user);
          await syncUserProfile(mappedUser);
        } else {
          setUser(null);
          setProfile(null);
          setActiveTab('dashboard');
          setAppView('landing');
        }
      } catch {
        setUser(null);
        setActiveTab('dashboard');
        setAppView('auth');
      }
    });

    return () => {
      isMounted = false;
      authListener?.subscription?.unsubscribe();
    };
  }, [syncUserProfile]);

  const toggleDarkMode = () => {
    setIsDarkMode(!isDarkMode);
    if (!isDarkMode) {
      document.body.setAttribute('data-theme', 'dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.body.removeAttribute('data-theme');
      localStorage.setItem('theme', 'light');
    }
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard': return <Dashboard user={user} profile={profile} userId={user?.id} setActiveTab={setActiveTab} />;
      case 'resume': return profile?.goal_type === 'placement' ? <ResumeAnalyzer userId={user?.id} /> : <Dashboard user={user} profile={profile} userId={user?.id} setActiveTab={setActiveTab} />;
      case 'interview': return <MockInterview userId={user?.id} />;
      case 'studyplan': return <StudyPlan userId={user?.id} />;
      case 'notes': return <Notes />;
      case 'dsa': return <DSA />;
      case 'profile': return <Profile user={user} profile={profile} userId={user?.id} onProfileSaved={setProfile} />;
      default: return <Dashboard user={user} profile={profile} userId={user?.id} setActiveTab={setActiveTab} />;
    }
  };

  const handleStart = () => setAppView('auth');

  const handleLogin = (loggedInUser) => {
    void syncUserProfile(loggedInUser);
  };

  const handleLogout = async () => {
    if (!isSupabaseConfigured) {
      setUser(null);
      setActiveTab('dashboard');
      setAppView('landing');
      return;
    }

    try {
      await signOutUser();
    } catch {
      setUser(null);
      setActiveTab('dashboard');
      setAppView('landing');
    }
  };

  if (!authReady) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: 'var(--text-secondary)' }}>
        Checking session...
      </div>
    );
  }

  if (appView === 'landing') {
    return <Landing onStart={handleStart} />;
  }

  if (appView === 'auth') {
    return <Auth onLogin={handleLogin} />;
  }

  if (appView === 'onboarding') {
    return (
      <Onboarding
        user={user}
        profile={profile}
        onComplete={async (savedProfile) => {
          setProfile(savedProfile);
          setAppView('app');
        }}
      />
    );
  }

  return (
    <div className="app-container">
      <Sidebar 
        activeTab={activeTab} 
        setActiveTab={setActiveTab} 
        isOpen={isSidebarOpen} 
        setIsOpen={setIsSidebarOpen} 
        goalType={profile?.goal_type}
      />
      <div className={`main-content ${isSidebarOpen ? '' : 'sidebar-closed'}`}>
        <Header 
          user={user}
          isDarkMode={isDarkMode} 
          toggleDarkMode={toggleDarkMode}
          toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
          onLogout={handleLogout}
          onOpenProfile={() => setActiveTab('profile')}
        />
        <main style={{ padding: '24px', flex: 1, display: 'flex', flexDirection: 'column' }}>
          {renderContent()}
        </main>
      </div>
    </div>
  );
}

export default App;
