import { Request, Response } from 'express';
import { prisma } from '../main';
import { calculateSM2Interval } from '../services/spacedRepetition.service';

export const getWordsForReview = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const limit = parseInt(req.query.limit as string) || 10;

    // Get words due for review
    const wordsDue = await prisma.userWord.findMany({
      where: {
        userId: user.id,
        nextReviewDate: { lte: new Date() }
      },
      include: {
        word: true
      },
      orderBy: { nextReviewDate: 'asc' },
      take: limit
    });

    // If not enough words due, get some new words from user's level
    if (wordsDue.length < limit) {
      const newWordsNeeded = limit - wordsDue.length;
      
      const newWords = await prisma.word.findMany({
        where: {
          cefrLevel: user.cefrLevel,
          userWords: {
            none: {
              userId: user.id
            }
          }
        },
        take: newWordsNeeded
      });

      // Add new words to user's learning list
      for (const word of newWords) {
        await prisma.userWord.create({
          data: {
            userId: user.id,
            wordId: word.id,
            easeFactor: 2.5,
            interval: 0,
            repetitions: 0,
            nextReviewDate: new Date()
          }
        });
      }

      const newWordRecords = await prisma.userWord.findMany({
        where: {
          userId: user.id,
          wordId: { in: newWords.map(w => w.id) }
        },
        include: { word: true }
      });

      return res.json({
        words: [...wordsDue, ...newWordRecords],
        count: wordsDue.length + newWordRecords.length
      });
    }

    res.json({
      words: wordsDue,
      count: wordsDue.length
    });
  } catch (error) {
    console.error('Get words for review error:', error);
    res.status(500).json({ error: 'Failed to get words for review' });
  }
};

export const getWordsByLevel = async (req: Request, res: Response) => {
  try {
    const { level } = req.params;
    const user = (req as any).user;

    if (!['A1', 'A2', 'B1', 'B2', 'C1'].includes(level)) {
      return res.status(400).json({ error: 'Invalid CEFR level' });
    }

    const words = await prisma.word.findMany({
      where: { cefrLevel: level as any },
      include: {
        userWords: {
          where: { userId: user.id },
          select: {
            masteryLevel: true,
            nextReviewDate: true
          }
        }
      },
      take: 50
    });

    res.json({ words });
  } catch (error) {
    console.error('Get words by level error:', error);
    res.status(500).json({ error: 'Failed to get words' });
  }
};

export const addWordToUser = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const { wordId } = req.params;

    const existingWord = await prisma.userWord.findUnique({
      where: {
        userId_wordId: {
          userId: user.id,
          wordId: parseInt(wordId)
        }
      }
    });

    if (existingWord) {
      return res.status(400).json({ error: 'Word already added' });
    }

    const userWord = await prisma.userWord.create({
      data: {
        userId: user.id,
        wordId: parseInt(wordId),
        easeFactor: 2.5,
        interval: 0,
        repetitions: 0,
        nextReviewDate: new Date()
      },
      include: { word: true }
    });

    res.json(userWord);
  } catch (error) {
    console.error('Add word error:', error);
    res.status(500).json({ error: 'Failed to add word' });
  }
};

export const updateWordProgress = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const { wordId } = req.params;
    const { quality } = req.body; // 0-4: Forgot, Hard, Normal, Easy

    if (quality === undefined || quality < 0 || quality > 4) {
      return res.status(400).json({ error: 'Invalid quality rating' });
    }

    const userWord = await prisma.userWord.findUnique({
      where: {
        userId_wordId: {
          userId: user.id,
          wordId: parseInt(wordId)
        }
      },
      include: { word: true }
    });

    if (!userWord) {
      return res.status(404).json({ error: 'Word not found' });
    }

    // Calculate new SM-2 parameters
    const sm2Result = calculateSM2Interval(
      userWord.easeFactor,
      userWord.interval,
      userWord.repetitions,
      quality
    );

    // Update user word
    const updatedUserWord = await prisma.userWord.update({
      where: { id: userWord.id },
      data: {
        easeFactor: sm2Result.easeFactor,
        interval: sm2Result.interval,
        repetitions: sm2Result.repetitions,
        nextReviewDate: sm2Result.nextReviewDate,
        lastReviewedAt: new Date(),
        masteryLevel: Math.min(userWord.masteryLevel + 1, 10)
      },
      include: { word: true }
    });

    // Update user's daily progress
    await prisma.user.update({
      where: { id: user.id },
      data: {
        dailyProgress: { increment: 1 },
        xp: { increment: 10 },
        lastActiveDate: new Date()
      }
    });

    // Check and update streak
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (!user.lastActiveDate || user.lastActiveDate < today) {
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);
      
      if (user.lastActiveDate && user.lastActiveDate >= yesterday) {
        // Continue streak
        await prisma.user.update({
          where: { id: user.id },
          data: { streak: { increment: 1 } }
        });
      } else if (!user.lastActiveDate || user.streak === 0) {
        // First day or starting new streak
        await prisma.user.update({
          where: { id: user.id },
          data: { streak: 1 }
        });
      }
      // else: streak is broken (don't update, let it reset on next login)
    }

    res.json(updatedUserWord);
  } catch (error) {
    console.error('Update word progress error:', error);
    res.status(500).json({ error: 'Failed to update word progress' });
  }
};
