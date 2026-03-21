import crypto from 'crypto';
import { Request, Response, NextFunction } from 'express';
import { prisma } from '../main';
import jwt from 'jsonwebtoken';

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || '';

interface TelegramInitData {
  user: {
    id: number;
    first_name?: string;
    last_name?: string;
    username?: string;
    language_code?: string;
  };
  hash: string;
  auth_date: string;
  [key: string]: any;
}

export const authenticateTelegramUser = async (req: Request, res: Response) => {
  try {
    const initData = req.body.initData as TelegramInitData;
    
    if (!initData || !initData.hash) {
      return res.status(400).json({ error: 'Invalid Telegram data' });
    }

    // Verify Telegram signature
    const receivedHash = initData.hash;
    const dataCheckString = Object.keys(initData)
      .filter(key => key !== 'hash')
      .sort()
      .map(key => `${key}=${initData[key]}`)
      .join('\n');

    const secretKey = crypto.createHmac('sha256', 'WebAppData').update(BOT_TOKEN).digest();
    const calculatedHash = crypto.createHmac('sha256', secretKey).update(dataCheckString).digest('hex');

    if (calculatedHash !== receivedHash) {
      return res.status(401).json({ error: 'Invalid Telegram signature' });
    }

    // Check if auth_date is not older than 24 hours
    const authDate = new Date(parseInt(initData.auth_date) * 1000);
    const now = new Date();
    const hoursPassed = (now.getTime() - authDate.getTime()) / (1000 * 60 * 60);
    
    if (hoursPassed > 24) {
      return res.status(401).json({ error: 'Telegram data expired' });
    }

    // Find or create user
    let user = await prisma.user.findUnique({
      where: { telegramId: BigInt(initData.user.id) }
    });

    if (!user) {
      // Create new user
      user = await prisma.user.create({
        data: {
          telegramId: BigInt(initData.user.id),
          username: initData.user.username || null,
          firstName: initData.user.first_name || null,
          lastName: initData.user.last_name || null,
          languageCode: initData.user.language_code || 'en',
          cefrLevel: 'A1',
          xp: 0,
          level: 1,
          streak: 0,
          dailyGoal: 10,
          dailyProgress: 0
        }
      });
    } else {
      // Update user info
      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          username: initData.user.username || user.username,
          firstName: initData.user.first_name || user.firstName,
          lastName: initData.user.last_name || user.lastName,
          languageCode: initData.user.language_code || user.languageCode
        }
      });
    }

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, telegramId: user.telegramId },
      process.env.JWT_SECRET || 'your-secret-key',
      { expiresIn: '30d' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        telegramId: user.telegramId.toString(),
        username: user.username,
        firstName: user.firstName,
        lastName: user.lastName,
        languageCode: user.languageCode,
        cefrLevel: user.cefrLevel,
        xp: user.xp,
        level: user.level,
        streak: user.streak,
        dailyGoal: user.dailyGoal,
        dailyProgress: user.dailyProgress,
        needsPlacementTest: user.cefrLevel === 'A1' && user.xp === 0
      }
    });
  } catch (error) {
    console.error('Authentication error:', error);
    res.status(500).json({ error: 'Authentication failed' });
  }
};

export const authMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key') as { userId: number };
    
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      include: {
        userWords: {
          where: {
            nextReviewDate: {
              lte: new Date()
            }
          },
          select: {
            id: true,
            word: true,
            easeFactor: true,
            interval: true,
            repetitions: true,
            nextReviewDate: true
          }
        }
      }
    });

    if (!user) {
      return res.status(401).json({ error: 'User not found' });
    }

    (req as any).user = user;
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(401).json({ error: 'Invalid token' });
  }
};
