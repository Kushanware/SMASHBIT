// src/App.jsx - Main router setup

import { useState, useEffect, useCallback } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import './App.css';

// Pages
import Landing from './pages/Landing';
import Auth from './pages/Auth';
import Onboarding from './pages/Onboarding';
import Dashboard from './pages/Dashboard';
import StudyPlan from './pages/StudyPlan';
import ResumeAnalyzer from './pages/ResumeAnalyzer';
import MockInterview from './pages/MockInterview';
import Notes from './pages/Notes';
import ExamPlan from './pages/ExamPlan';
import Profile from './pages/Profile';
import DSA from './pages/DSA';

// Utilities & API
import { getCurrentSession, getProfile, mapAuthUser, onAuthStateChange, signOutUser, upsertProfile } from './api';
import { isSupabaseConfigured } from './supabaseClient';

// Protected Route Component
function ProtectedRoute({ children, isAuthenticated, onboardingComplete }) {
  if (!isAuthenticated) return <Navigate to="/auth" replace />;
  if (!onboardingComplete) return <Navigate to="/onboarding" replace />;
  return children;
}

function App() {
  const [user, setUser] = useState(null);
  const [profile, setProfile] = useState(null);
  const [authReady, setAuthReady] = useState(!isSupabaseConfigured);
  const [isDarkMode, setIsDarkMode] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const theme = localStorage.getItem('theme');
    if (theme === 'dark') {
      setIsDarkMode(true);
      document.body.setAttribute('data-theme', 'dark');
    }
  }, []);

  const syncUserProfile = useCallback(async (authUser) => {
    try {
      let currentProfile = await getProfile(authUser.id);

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
    } catch (error) {
      console.error('Error syncing profile:', error);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) {
      setAuthReady(true);
      setLoading(false);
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
      } catch (error) {
        console.error('Auth init error:', error);
      } finally {
        if (isMounted) {
          setAuthReady(true);
          setLoading(false);
        }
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
        }
      } catch (error) {
        console.error('Auth state change error:', error);
      }
    });

    return () => {
      isMounted = false;
      authListener?.subscription?.unsubscribe?.();
    };
  }, [syncUserProfile]);

  const handleLogout = async () => {
    await signOutUser();
    setUser(null);
    setProfile(null);
  };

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

  const onboardingComplete = profile?.onboarding_completed === true;
  const isAuthenticated = !!user;

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <h2>Loading...</h2>
      </div>
    );
  }

  if (!authReady) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100vh' }}>
        <h2>Initializing...</h2>
      </div>
    );
  }

  return (
    <Router>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/auth" element={<Auth onSuccess={() => {}} />} />
        <Route
          path="/onboarding"
          element={
            isAuthenticated ? (
              <Onboarding user={user} profile={profile} onComplete={() => setProfile({ ...profile, onboarding_completed: true })} />
            ) : (
              <Navigate to="/auth" replace />
            )
          }
        />
        <Route
          path="/dashboard"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} onboardingComplete={onboardingComplete}>
              <Dashboard user={user} profile={profile} onLogout={handleLogout} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/study-plan"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} onboardingComplete={onboardingComplete}>
              <StudyPlan user={user} profile={profile} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/resume"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} onboardingComplete={onboardingComplete}>
              <ResumeAnalyzer user={user} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/interview"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} onboardingComplete={onboardingComplete}>
              <MockInterview user={user} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/notes"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} onboardingComplete={onboardingComplete}>
              <Notes user={user} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/exam-plan"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} onboardingComplete={onboardingComplete}>
              <ExamPlan user={user} profile={profile} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/dsa"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} onboardingComplete={onboardingComplete}>
              <DSA user={user} />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute isAuthenticated={isAuthenticated} onboardingComplete={onboardingComplete}>
              <Profile user={user} profile={profile} onLogout={handleLogout} isDarkMode={isDarkMode} onToggleDarkMode={toggleDarkMode} />
            </ProtectedRoute>
          }
        />
      </Routes>
    </Router>
  );
}

export default App;
