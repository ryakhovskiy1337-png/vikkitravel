import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import Dashboard from './pages/Dashboard';
import Exercise from './pages/Exercise';
import Profile from './pages/Profile';
import PlacementTest from './pages/PlacementTest';
import { useAppStore } from './store/app.store';
import { api } from './api/api';

function App() {
  const { setUser, token, user, loading, setLoading } = useAppStore();
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    // Initialize Telegram WebApp
    if (window.Telegram && window.Telegram.WebApp) {
      const tg = window.Telegram.WebApp;
      tg.ready();
      tg.expand();

      // Get theme colors
      const style = getComputedStyle(document.body);
      document.documentElement.style.setProperty('--tg-theme-bg-color', tg.backgroundColor || '#ffffff');
      document.documentElement.style.setProperty('--tg-theme-text-color', tg.textColor || '#000000');
      document.documentElement.style.setProperty('--tg-theme-button-color', tg.buttonColor || '#3390ec');
      document.documentElement.style.setProperty('--tg-theme-button-text-color', tg.buttonTextColor || '#ffffff');
    }

    // Authenticate user
    authenticateUser();
  }, []);

  const authenticateUser = async () => {
    try {
      const tg = window.Telegram?.WebApp;
      
      if (!tg?.initData) {
        console.warn('No Telegram initData found');
        setLoading(false);
        setInitialized(true);
        return;
      }

      const response = await api.auth.telegram(tg.initData);
      
      if (response.token) {
        localStorage.setItem('token', response.token);
        setUser(response.user);
      }
    } catch (error) {
      console.error('Authentication failed:', error);
    } finally {
      setLoading(false);
      setInitialized(true);
    }
  };

  if (loading || !initialized) {
    return (
      <div className="app-container flex-center">
        <div className="text-center">
          <div className="loader"></div>
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      <div className="app-container">
        <Routes>
          <Route path="/" element={user ? <Dashboard /> : <Navigate to="/placement" />} />
          <Route path="/exercise" element={user ? <Exercise /> : <Navigate to="/" />} />
          <Route path="/profile" element={user ? <Profile /> : <Navigate to="/" />} />
          <Route path="/placement" element={!user?.needsPlacementTest ? <Navigate to="/" /> : <PlacementTest />} />
        </Routes>
      </div>
    </BrowserRouter>
  );
}

export default App;
