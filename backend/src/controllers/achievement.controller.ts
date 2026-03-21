import { Request, Response } from 'express';
import { prisma } from '../main';

export const getAchievements = async (req: Request, res: Response) => {
  try {
    const achievements = await prisma.achievement.findMany({
      orderBy: { threshold: 'asc' }
    });

    res.json(achievements);
  } catch (error) {
    console.error('Get achievements error:', error);
    res.status(500).json({ error: 'Failed to get achievements' });
  }
};

export const getUserAchievements = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    const userAchievements = await prisma.userAchievement.findMany({
      where: { userId: user.id },
      include: {
        achievement: true
      },
      orderBy: { unlockedAt: 'desc' }
    });

    // Get all achievements to show locked ones
    const allAchievements = await prisma.achievement.findMany();

    const achievementsWithStatus = allAchievements.map(achievement => {
      const userAchievement = userAchievements.find(
        ua => ua.achievementId === achievement.id
      );

      return {
        ...achievement,
        unlocked: !!userAchievement,
        unlockedAt: userAchievement?.unlockedAt
      };
    });

    res.json(achievementsWithStatus);
  } catch (error) {
    console.error('Get user achievements error:', error);
    res.status(500).json({ error: 'Failed to get user achievements' });
  }
};

export const claimAchievement = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const { id } = req.params;

    const achievement = await prisma.achievement.findUnique({
      where: { id: parseInt(id) }
    });

    if (!achievement) {
      return res.status(404).json({ error: 'Achievement not found' });
    }

    // Check if already unlocked
    const existing = await prisma.userAchievement.findUnique({
      where: {
        userId_achievementId: {
          userId: user.id,
          achievementId: parseInt(id)
        }
      }
    });

    if (existing) {
      return res.status(400).json({ error: 'Achievement already claimed' });
    }

    // Verify achievement is earned
    let earned = false;
    switch (achievement.type) {
      case 'streak':
        earned = user.streak >= achievement.threshold;
        break;
      case 'words_learned':
        const wordsLearned = await prisma.userWord.count({
          where: { userId: user.id, masteryLevel: { gte: 3 } }
        });
        earned = wordsLearned >= achievement.threshold;
        break;
      case 'xp':
        earned = user.xp >= achievement.threshold;
        break;
      case 'exercises':
        const exerciseCount = await prisma.exerciseSession.count({
          where: { userId: user.id }
        });
        earned = exerciseCount >= achievement.threshold;
        break;
    }

    if (!earned) {
      return res.status(400).json({ error: 'Achievement not yet earned' });
    }

    // Award achievement
    const userAchievement = await prisma.userAchievement.create({
      data: {
        userId: user.id,
        achievementId: parseInt(id)
      },
      include: {
        achievement: true
      }
    });

    res.json(userAchievement);
  } catch (error) {
    console.error('Claim achievement error:', error);
    res.status(500).json({ error: 'Failed to claim achievement' });
  }
};
