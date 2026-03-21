import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

const apiClient = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Add token to requests
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle errors
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.reload();
    }
    return Promise.reject(error);
  }
);

export const api = {
  auth: {
    telegram: async (initData: string) => {
      const response = await apiClient.post('/auth/telegram', { initData });
      return response.data;
    }
  },

  user: {
    getProfile: async () => {
      const response = await apiClient.get('/user/profile');
      return response.data;
    },
    updateProfile: async (data: any) => {
      const response = await apiClient.put('/user/profile', data);
      return response.data;
    },
    updateDailyGoal: async (dailyGoal: number) => {
      const response = await apiClient.put('/user/daily-goal', { dailyGoal });
      return response.data;
    },
    getStats: async () => {
      const response = await apiClient.get('/user/stats');
      return response.data;
    }
  },

  words: {
    getReview: async (limit?: number) => {
      const response = await apiClient.get('/words/review', { params: { limit } });
      return response.data;
    },
    getByLevel: async (level: string) => {
      const response = await apiClient.get(`/words/level/${level}`);
      return response.data;
    },
    addWord: async (wordId: number) => {
      const response = await apiClient.post(`/words/${wordId}/add`);
      return response.data;
    },
    updateProgress: async (wordId: number, quality: number) => {
      const response = await apiClient.put(`/words/${wordId}/progress`, { quality });
      return response.data;
    }
  },

  exercises: {
    start: async (type?: string, wordCount?: number) => {
      const response = await apiClient.post('/exercises/start', { type, wordCount });
      return response.data;
    },
    submit: async (sessionId: number, answers: any[]) => {
      const response = await apiClient.post('/exercises/submit', { sessionId, answers });
      return response.data;
    },
    getHistory: async (limit?: number) => {
      const response = await apiClient.get('/exercises/history', { params: { limit } });
      return response.data;
    },
    generatePlacementTest: async () => {
      const response = await apiClient.post('/exercises/placement-test');
      return response.data;
    }
  },

  achievements: {
    getAll: async () => {
      const response = await apiClient.get('/achievements');
      return response.data;
    },
    getUserAchievements: async () => {
      const response = await apiClient.get('/achievements/user');
      return response.data;
    },
    claim: async (id: number) => {
      const response = await apiClient.post(`/achievements/${id}/claim`);
      return response.data;
    }
  }
};
