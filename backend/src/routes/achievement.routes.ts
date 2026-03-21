import { Router } from 'express';
import { getAchievements, getUserAchievements, claimAchievement } from '../controllers/achievement.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

// All routes require authentication
router.use(authMiddleware);

// GET /api/achievements - Get all available achievements
router.get('/', getAchievements);

// GET /api/achievements/user - Get user's unlocked achievements
router.get('/user', getUserAchievements);

// POST /api/achievements/:id/claim - Claim an achievement
router.post('/:id/claim', claimAchievement);

export default router;
