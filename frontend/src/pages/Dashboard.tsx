import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store/app.store';
import { api } from '../api/api';

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, updateUser } = useAppStore();
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    loadStats();
    setupTelegramUI();
  }, []);

  const loadStats = async () => {
    try {
      const data = await api.user.getStats();
      setStats(data);
    } catch (error) {
      console.error('Failed to load stats:', error);
    }
  };

  const setupTelegramUI = () => {
    const tg = window.Telegram?.WebApp;
    if (!tg) return;

    tg.MainButton.text = 'START TRAINING';
    tg.MainButton.color = getComputedStyle(document.documentElement).getPropertyValue('--tg-theme-button-color').trim();
    tg.MainButton.textColor = getComputedStyle(document.documentElement).getPropertyValue('--tg-theme-button-text-color').trim();
    tg.MainButton.show();
    tg.MainButton.onClick(() => {
      navigate('/exercise');
    });

    return () => {
      tg.MainButton.hide();
      tg.MainButton.offClick(() => {});
    };
  };

  const progressPercent = user ? Math.min((user.dailyProgress / user.dailyGoal) * 100, 100) : 0;

  return (
    <div className="dashboard">
      {/* Header */}
      <header className="dashboard-header">
        <div className="user-info">
          <h2>Hello, {user?.firstName || 'Learner'}! 👋</h2>
          <p className="level-badge">Level {user?.level} • {user?.cefrLevel}</p>
        </div>
        <div className="xp-container">
          <div className="xp-bar">
            <div 
              className="xp-fill" 
              style={{ width: `${(user?.xp % 100)}%` }}
            ></div>
          </div>
          <span className="xp-text">{user?.xp % 100}/100 XP</span>
        </div>
      </header>

      {/* Streak Card */}
      <div className="streak-card">
        <div className="streak-icon">🔥</div>
        <div className="streak-info">
          <span className="streak-count">{user?.streak || 0}</span>
          <span className="streak-label">Day Streak</span>
        </div>
      </div>

      {/* Daily Goal Progress */}
      <div className="daily-goal-card">
        <div className="flex-between mb-2">
          <h3>Daily Goal</h3>
          <span>{user?.dailyProgress}/{user?.dailyGoal} words</span>
        </div>
        <div className="progress-bar">
          <div 
            className="progress-fill" 
            style={{ width: `${progressPercent}%` }}
          ></div>
        </div>
        <p className="mt-2 text-center hint">
          {progressPercent >= 100 ? '🎉 Goal completed!' : 'Keep going!'}
        </p>
      </div>

      {/* Quick Stats */}
      {stats && (
        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-value">{stats.wordsLearned}</span>
            <span className="stat-label">Words Learned</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{stats.totalExercises}</span>
            <span className="stat-label">Exercises</span>
          </div>
          <div className="stat-card">
            <span className="stat-value">{Math.round(stats.totalStudyTime / 60)}</span>
            <span className="stat-label">Minutes</span>
          </div>
        </div>
      )}

      {/* Action Buttons */}
      <div className="action-buttons mt-3">
        <button 
          className="btn btn-primary btn-block"
          onClick={() => navigate('/exercise')}
        >
          📚 Start Exercise
        </button>
        
        <button 
          className="btn btn-secondary btn-block mt-2"
          onClick={() => navigate('/profile')}
        >
          👤 View Profile
        </button>
      </div>
    </div>
  );
}
