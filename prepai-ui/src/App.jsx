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
    let currentProfile = null;

    try {
      // First, try to fetch existing profile without modifying it
      currentProfile = await getProfile(authUser.id);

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
    } catch {
      // Keep user logged in even if profile sync fails temporarily.
      currentProfile = {
        id: authUser.id,
        email: authUser.email,
        full_name: authUser.name,
        onboarding_completed: false,
      };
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
        } else {
          setUser(null);
          setProfile(null);
          setActiveTab('dashboard');
          setAppView('auth');
        }
      } catch {
        if (!isMounted) return;
        setUser(null);
        setProfile(null);
        setActiveTab('dashboard');
        setAppView('auth');
      } finally {
        if (isMounted) setAuthReady(true);
      }
    };

    void initAuth();

    const { data: authListener } = onAuthStateChange(async (event, session) => {
      try {
        if (session?.user) {
          const mappedUser = mapAuthUser(session.user);
          await syncUserProfile(mappedUser);
        } else if (event === 'SIGNED_OUT') {
          setUser(null);
          setProfile(null);
          setActiveTab('dashboard');
          setAppView('auth');
        }
      } catch {
        setUser(null);
        setProfile(null);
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
      case 'resume': return profile?.goal_type === 'placement' ? <ResumeAnalyzer userId={user?.id} profile={profile} onProfileSaved={setProfile} /> : <Dashboard user={user} profile={profile} userId={user?.id} setActiveTab={setActiveTab} />;
      case 'interview': return <MockInterview userId={user?.id} />;
      case 'studyplan': return <StudyPlan userId={user?.id} />;
      case 'notes': return <Notes user={user} />;
      case 'dsa': return <DSA profile={profile} onProfileSaved={setProfile} />;
      case 'profile': return <Profile user={user} profile={profile} userId={user?.id} onProfileSaved={setProfile} />;
      default: return <Dashboard user={user} profile={profile} userId={user?.id} setActiveTab={setActiveTab} />;
    }
  };

  const handleStart = () => setAppView('auth');

  const handleLogin = async (loggedInUser) => {
    // Optimistic transition: user should not feel stuck on auth while profile sync runs.
    setUser(loggedInUser);
    setProfile((prev) => prev || {
      id: loggedInUser.id,
      email: loggedInUser.email,
      full_name: loggedInUser.name,
      onboarding_completed: false,
    });
    setAppView('onboarding');

    try {
      await syncUserProfile(loggedInUser);
    } catch {
      // Keep optimistic state; auth listener/session sync will reconcile.
    }
  };

  const handleLogout = async () => {
    if (!isSupabaseConfigured) {
      setUser(null);
      setProfile(null);
      setActiveTab('dashboard');
      setAppView('auth');
      return;
    }

    try {
      await signOutUser();
      // Do not rely solely on auth listener timing for UI transition.
      setUser(null);
      setProfile(null);
      setActiveTab('dashboard');
      setAppView('auth');
    } catch {
      setUser(null);
      setProfile(null);
      setActiveTab('dashboard');
      setAppView('auth');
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
