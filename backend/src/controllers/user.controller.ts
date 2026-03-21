import { Request, Response } from 'express';
import { prisma } from '../main';

export const getUserProfile = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    
    const wordsLearned = await prisma.userWord.count({
      where: {
        userId: user.id,
        masteryLevel: { gte: 3 }
      }
    });

    const totalStudyTime = await prisma.exerciseSession.aggregate({
      where: { userId: user.id },
      _sum: { duration: true }
    });

    res.json({
      id: user.id,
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
      lastActiveDate: user.lastActiveDate,
      frozenStreak: user.frozenStreak,
      stats: {
        wordsLearned,
        totalStudyTime: totalStudyTime._sum.duration || 0,
        totalExercises: await prisma.exerciseSession.count({
          where: { userId: user.id }
        })
      }
    });
  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({ error: 'Failed to get profile' });
  }
};

export const updateUserProfile = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const { languageCode, dailyGoal } = req.body;

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: {
        languageCode: languageCode || user.languageCode,
        dailyGoal: dailyGoal || user.dailyGoal
      }
    });

    res.json({
      id: updatedUser.id,
      username: updatedUser.username,
      languageCode: updatedUser.languageCode,
      dailyGoal: updatedUser.dailyGoal
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ error: 'Failed to update profile' });
  }
};

export const updateDailyGoal = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const { dailyGoal } = req.body;

    if (!dailyGoal || ![5, 10, 20].includes(dailyGoal)) {
      return res.status(400).json({ error: 'Invalid daily goal. Must be 5, 10, or 20.' });
    }

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: { dailyGoal }
    });

    res.json({ dailyGoal: updatedUser.dailyGoal });
  } catch (error) {
    console.error('Update daily goal error:', error);
    res.status(500).json({ error: 'Failed to update daily goal' });
  }
};

export const getUserStats = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    const [wordsLearned, totalStudyTime, exerciseHistory] = await Promise.all([
      prisma.userWord.count({
        where: {
          userId: user.id,
          masteryLevel: { gte: 3 }
        }
      }),
      prisma.exerciseSession.aggregate({
        where: { userId: user.id },
        _sum: { duration: true }
      }),
      prisma.exerciseSession.findMany({
        where: { userId: user.id },
        orderBy: { completedAt: 'desc' },
        take: 10,
        select: {
          exerciseType: true,
          correctAnswers: true,
          wordsCount: true,
          xpEarned: true,
          completedAt: true
        }
      })
    ]);

    // Get streak info
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    const exercisesToday = await prisma.exerciseSession.count({
      where: {
        userId: user.id,
        completedAt: { gte: today }
      }
    });

    res.json({
      wordsLearned,
      totalStudyTime: totalStudyTime._sum.duration || 0,
      totalExercises: await prisma.exerciseSession.count({
        where: { userId: user.id }
      }),
      currentStreak: user.streak,
      exercisesToday,
      recentActivity: exerciseHistory
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ error: 'Failed to get stats' });
  }
};
