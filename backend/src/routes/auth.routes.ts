import { Router } from 'express';
import { authenticateTelegramUser } from '../controllers/auth.controller';

const router = Router();

// POST /api/auth/telegram - Authenticate user via Telegram WebApp data
router.post('/telegram', authenticateTelegramUser);

export default router;
