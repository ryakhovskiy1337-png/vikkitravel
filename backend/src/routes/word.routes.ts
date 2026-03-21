import { Router } from 'express';
import { getWordsForReview, getWordsByLevel, addWordToUser, updateWordProgress } from '../controllers/word.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

// All routes require authentication
router.use(authMiddleware);

// GET /api/words/review - Get words due for review (Spaced Repetition)
router.get('/review', getWordsForReview);

// GET /api/words/level/:level - Get words by CEFR level
router.get('/level/:level', getWordsByLevel);

// POST /api/words/:wordId/add - Add word to user's learning list
router.post('/:wordId/add', addWordToUser);

// PUT /api/words/:wordId/progress - Update word progress (SM-2 algorithm)
router.put('/:wordId/progress', updateWordProgress);

export default router;
