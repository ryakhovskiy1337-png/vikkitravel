import { Router } from 'express';
import { getUserProfile, updateUserProfile, updateDailyGoal, getUserStats } from '../controllers/user.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

// All routes require authentication
router.use(authMiddleware);

// GET /api/user/profile - Get user profile
router.get('/profile', getUserProfile);

// PUT /api/user/profile - Update user profile
router.put('/profile', updateUserProfile);

// PUT /api/user/daily-goal - Update daily goal
router.put('/daily-goal', updateDailyGoal);

// GET /api/user/stats - Get user statistics
router.get('/stats', getUserStats);

export default router;
