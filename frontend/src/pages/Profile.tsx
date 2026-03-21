import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store/app.store';
import { api } from '../api/api';

export default function Profile() {
  const navigate = useNavigate();
  const { user, updateUser } = useAppStore();
  const [achievements, setAchievements] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    loadProfileData();
    setupTelegramUI();
  }, []);

  const loadProfileData = async () => {
    try {
      const [achievementsData, statsData] = await Promise.all([
        api.achievements.getUserAchievements(),
        api.user.getStats()
      ]);
      setAchievements(achievementsData);
      setStats(statsData);
    } catch (error) {
      console.error('Failed to load profile data:', error);
    }
  };

  const setupTelegramUI = () => {
    const tg = window.Telegram?.WebApp;
    if (!tg) return;

    tg.BackButton.show();
    tg.BackButton.onClick(() => {
      navigate('/');
    });
  };

  const unlockedCount = achievements.filter(a => a.unlocked).length;
  const totalCount = achievements.length;

  return (
    <div className="profile">
      <h1 className="text-center mb-3">Profile</h1>

      {/* User Info Card */}
      <div className="user-card">
        <div className="avatar">
          {user?.firstName?.charAt(0) || 'U'}
        </div>
        <div className="user-details">
          <h2>{user?.firstName || 'User'}</h2>
          <p>@{user?.username || 'telegram_user'}</p>
          <div className="badges mt-2">
            <span className="badge">Level {user?.level}</span>
            <span className="badge">{user?.cefrLevel}</span>
          </div>
        </div>
      </div>

      {/* Stats Overview */}
      <div className="stats-section mt-3">
        <h3>Statistics</h3>
        <div className="stats-grid">
          <div className="stat-item">
            <span className="stat-number">{user?.streak || 0}</span>
            <span className="stat-label">Day Streak 🔥</span>
          </div>
          <div className="stat-item">
            <span className="stat-number">{user?.xp || 0}</span>
            <span className="stat-label">Total XP ⭐</span>
          </div>
          <div className="stat-item">
            <span className="stat-number">{stats?.wordsLearned || 0}</span>
            <span className="stat-label">Words Learned 📚</span>
          </div>
          <div className="stat-item">
            <span className="stat-number">{stats?.totalExercises || 0}</span>
            <span className="stat-label">Exercises ✓</span>
          </div>
        </div>
      </div>

      {/* Achievements */}
      <div className="achievements-section mt-3">
        <h3>Achievements ({unlockedCount}/{totalCount})</h3>
        <div className="achievements-grid">
          {achievements.map((achievement) => (
            <div 
              key={achievement.id} 
              className={`achievement-card ${achievement.unlocked ? 'unlocked' : 'locked'}`}
            >
              <div className="achievement-icon">
                {achievement.unlocked ? '🏆' : '🔒'}
              </div>
              <div className="achievement-info">
                <h4>{achievement.name}</h4>
                <p>{achievement.description}</p>
                {achievement.unlocked && achievement.unlockedAt && (
                  <span className="unlocked-date">
                    {new Date(achievement.unlockedAt).toLocaleDateString()}
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Settings */}
      <div className="settings-section mt-3">
        <h3>Settings</h3>
        <div className="setting-item">
          <span>Daily Goal</span>
          <select 
            value={user?.dailyGoal}
            onChange={(e) => {
              const newGoal = parseInt(e.target.value);
              api.user.updateDailyGoal(newGoal);
              updateUser({ dailyGoal: newGoal });
            }}
          >
            <option value="5">5 words/day</option>
            <option value="10">10 words/day</option>
            <option value="20">20 words/day</option>
          </select>
        </div>
        
        <div className="setting-item">
          <span>Language</span>
          <span className="hint">{user?.languageCode.toUpperCase()}</span>
        </div>
      </div>

      {/* Recent Activity */}
      {stats?.recentActivity && stats.recentActivity.length > 0 && (
        <div className="activity-section mt-3">
          <h3>Recent Activity</h3>
          <div className="activity-list">
            {stats.recentActivity.slice(0, 5).map((activity: any, idx: number) => (
              <div key={idx} className="activity-item">
                <div className="activity-icon">
                  {activity.exerciseType === 'MULTIPLE_CHOICE' ? '📝' : 
                   activity.exerciseType === 'WORD_ORDER' ? '🔤' : '🎧'}
                </div>
                <div className="activity-details">
                  <span>{activity.exerciseType.replace('_', ' ')}</span>
                  <span className="activity-score">
                    {activity.correctAnswers}/{activity.wordsCount} correct
                  </span>
                </div>
                <div className="activity-xp">
                  +{activity.xpEarned} XP
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
