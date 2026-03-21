import { Router } from 'express';
import { 
  startExercise, 
  submitExercise, 
  getExerciseHistory,
  generatePlacementTest 
} from '../controllers/exercise.controller';
import { authMiddleware } from '../middleware/auth.middleware';

const router = Router();

// All routes require authentication
router.use(authMiddleware);

// POST /api/exercises/start - Start a new exercise session
router.post('/start', startExercise);

// POST /api/exercises/submit - Submit exercise results
router.post('/submit', submitExercise);

// GET /api/exercises/history - Get user's exercise history
router.get('/history', getExerciseHistory);

// POST /api/exercises/placement-test - Generate placement test
router.post('/placement-test', generatePlacementTest);

export default router;
