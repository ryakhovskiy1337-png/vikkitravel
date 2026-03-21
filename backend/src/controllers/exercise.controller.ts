import { Request, Response } from 'express';
import { prisma } from '../main';
import leven from 'leven';

export const startExercise = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const { type, wordCount = 5 } = req.body;

    // Validate exercise type
    const validTypes = ['MULTIPLE_CHOICE', 'WORD_ORDER', 'CLOZE_TEST', 'LISTEN_AND_TYPE'];
    if (type && !validTypes.includes(type)) {
      return res.status(400).json({ error: 'Invalid exercise type' });
    }

    // Get words for exercise
    const wordsDue = await prisma.userWord.findMany({
      where: {
        userId: user.id,
        nextReviewDate: { lte: new Date() }
      },
      include: { word: true },
      take: wordCount
    });

    // If not enough review words, get new words
    let words = wordsDue;
    if (wordsDue.length < wordCount) {
      const newWords = await prisma.word.findMany({
        where: {
          cefrLevel: user.cefrLevel,
          userWords: { none: { userId: user.id } }
        },
        take: wordCount - wordsDue.length
      });

      // Add new words to user's list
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

      const newUserWords = await prisma.userWord.findMany({
        where: {
          userId: user.id,
          wordId: { in: newWords.map(w => w.id) }
        },
        include: { word: true }
      });

      words = [...wordsDue, ...newUserWords];
    }

    // Generate exercise questions based on type
    const questions = await generateQuestions(words, type || getRandomExerciseType());

    // Create exercise session
    const session = await prisma.exerciseSession.create({
      data: {
        userId: user.id,
        exerciseType: questions.type,
        wordsCount: words.length,
        correctAnswers: 0,
        xpEarned: 0,
        duration: 0
      }
    });

    res.json({
      sessionId: session.id,
      exerciseType: questions.type,
      questions: questions.items,
      totalQuestions: questions.items.length
    });
  } catch (error) {
    console.error('Start exercise error:', error);
    res.status(500).json({ error: 'Failed to start exercise' });
  }
};

export const submitExercise = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const { sessionId, answers } = req.body;

    if (!sessionId || !answers) {
      return res.status(400).json({ error: 'Missing session ID or answers' });
    }

    // Get exercise session
    const session = await prisma.exerciseSession.findUnique({
      where: { id: parseInt(sessionId) },
      include: { user: true }
    });

    if (!session || session.userId !== user.id) {
      return res.status(404).json({ error: 'Session not found' });
    }

    // Calculate results
    let correctCount = 0;
    const wordResults: Array<{ wordId: number; quality: number }> = [];

    for (const answer of answers) {
      const isCorrect = checkAnswer(answer.question, answer.userAnswer, answer.correctAnswer);
      
      if (isCorrect) {
        correctCount++;
      }

      // Calculate quality (0-4) based on correctness
      const quality = isCorrect ? (answer.confidence || 3) : 1;
      wordResults.push({ wordId: answer.wordId, quality });
    }

    // Update word progress for each word
    for (const result of wordResults) {
      try {
        await updateWordProgress(user.id, result.wordId, result.quality);
      } catch (error) {
        console.error('Error updating word progress:', error);
      }
    }

    // Calculate XP earned
    const baseXP = correctCount * 10;
    const bonusXP = correctCount === answers.length ? 20 : 0; // Perfect score bonus
    const totalXP = baseXP + bonusXP;

    // Update session
    const updatedSession = await prisma.exerciseSession.update({
      where: { id: session.id },
      data: {
        correctAnswers: correctCount,
        xpEarned: totalXP,
        duration: Math.floor((Date.now() - session.createdAt.getTime()) / 1000)
      }
    });

    // Update user XP and level
    const newXp = user.xp + totalXP;
    const newLevel = Math.floor(newXp / 100) + 1;

    await prisma.user.update({
      where: { id: user.id },
      data: {
        xp: newXp,
        level: newLevel,
        dailyProgress: { increment: answers.length }
      }
    });

    // Check for achievements
    await checkAchievements(user.id);

    res.json({
      sessionId: session.id,
      correctAnswers: correctCount,
      totalQuestions: answers.length,
      xpEarned: totalXP,
      newLevel: newLevel,
      results: answers.map((a: any, i: number) => ({
        wordId: a.wordId,
        isCorrect: checkAnswer(a.question, a.userAnswer, a.correctAnswer),
        userAnswer: a.userAnswer,
        correctAnswer: a.correctAnswer
      }))
    });
  } catch (error) {
    console.error('Submit exercise error:', error);
    res.status(500).json({ error: 'Failed to submit exercise' });
  }
};

export const getExerciseHistory = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;
    const limit = parseInt(req.query.limit as string) || 20;

    const sessions = await prisma.exerciseSession.findMany({
      where: { userId: user.id },
      orderBy: { completedAt: 'desc' },
      take: limit,
      select: {
        id: true,
        exerciseType: true,
        wordsCount: true,
        correctAnswers: true,
        xpEarned: true,
        duration: true,
        completedAt: true
      }
    });

    // Calculate stats
    const totalSessions = await prisma.exerciseSession.count({
      where: { userId: user.id }
    });

    const avgAccuracy = await prisma.exerciseSession.aggregate({
      where: { userId: user.id },
      _avg: { correctAnswers: true },
      _sum: { wordsCount: true }
    });

    res.json({
      sessions,
      stats: {
        totalSessions,
        averageAccuracy: avgAccuracy._sum.wordsCount 
          ? (avgAccuracy._avg.correctAnswers! / avgAccuracy._sum.wordsCount) * 100 
          : 0
      }
    });
  } catch (error) {
    console.error('Get exercise history error:', error);
    res.status(500).json({ error: 'Failed to get exercise history' });
  }
};

export const generatePlacementTest = async (req: Request, res: Response) => {
  try {
    const user = (req as any).user;

    // Generate test with questions from different levels
    const levels = ['A1', 'A2', 'B1', 'B2', 'C1'];
    const questionsPerLevel = 4;
    const allQuestions = [];

    for (const level of levels) {
      const words = await prisma.word.findMany({
        where: { cefrLevel: level as any },
        take: questionsPerLevel
      });

      for (const word of words) {
        // Generate multiple choice question
        const otherWords = await prisma.word.findMany({
          where: {
            cefrLevel: level as any,
            id: { not: word.id }
          },
          take: 3
        });

        const options = [
          word.translation,
          ...otherWords.map(w => w.translation)
        ].sort(() => Math.random() - 0.5);

        allQuestions.push({
          wordId: word.id,
          level,
          question: word.word,
          options,
          correctAnswer: word.translation
        });
      }
    }

    // Shuffle questions
    const shuffledQuestions = allQuestions.sort(() => Math.random() - 0.5);

    res.json({
      questions: shuffledQuestions,
      totalQuestions: shuffledQuestions.length
    });
  } catch (error) {
    console.error('Generate placement test error:', error);
    res.status(500).json({ error: 'Failed to generate placement test' });
  }
};

// Helper functions

const getRandomExerciseType = () => {
  const types = ['MULTIPLE_CHOICE', 'WORD_ORDER', 'CLOZE_TEST', 'LISTEN_AND_TYPE'];
  return types[Math.floor(Math.random() * types.length)];
};

const generateQuestions = async (words: any[], type: string) => {
  const questions = [];

  for (const userWord of words) {
    const word = userWord.word;
    
    switch (type) {
      case 'MULTIPLE_CHOICE':
        const otherWords = await prisma.word.findMany({
          where: {
            cefrLevel: word.cefrLevel,
            id: { not: word.id }
          },
          take: 3
        });

        const options = [
          word.translation,
          ...otherWords.map(w => w.translation)
        ].sort(() => Math.random() - 0.5);

        questions.push({
          wordId: word.id,
          type: 'MULTIPLE_CHOICE',
          question: word.word,
          options,
          correctAnswer: word.translation,
          audioUrl: word.audioUrl,
          example: word.example
        });
        break;

      case 'WORD_ORDER':
        const sentenceWords = (word.example || `${word.word} is a word.`).split(' ');
        const shuffled = [...sentenceWords].sort(() => Math.random() - 0.5);
        
        questions.push({
          wordId: word.id,
          type: 'WORD_ORDER',
          question: 'Arrange the words to form a correct sentence',
          words: shuffled,
          correctAnswer: sentenceWords.join(' '),
          hint: word.word
        });
        break;

      case 'CLOZE_TEST':
        const sentence = word.example || `The ${word.word} is important.`;
        const wordsInSentence = sentence.split(' ');
        const targetIndex = wordsInSentence.findIndex(w => 
          w.toLowerCase().includes(word.word.toLowerCase())
        );
        
        if (targetIndex !== -1) {
          wordsInSentence[targetIndex] = '___';
        }

        questions.push({
          wordId: word.id,
          type: 'CLOZE_TEST',
          question: 'Fill in the blank',
          sentence: wordsInSentence.join(' '),
          correctAnswer: word.word,
          options: [word.word, ...(await getWrongOptions(word.cefrLevel, 3))]
        });
        break;

      case 'LISTEN_AND_TYPE':
        questions.push({
          wordId: word.id,
          type: 'LISTEN_AND_TYPE',
          question: 'Type what you hear',
          audioUrl: word.audioUrl,
          correctAnswer: word.word,
          hint: word.translation
        });
        break;
    }
  }

  return { type, items: questions };
};

const getWrongOptions = async (level: string, count: number) => {
  const words = await prisma.word.findMany({
    where: { cefrLevel: level as any },
    take: count
  });
  return words.map(w => w.word);
};

const checkAnswer = (question: string, userAnswer: string, correctAnswer: string): boolean => {
  // Normalize answers
  const normalize = (str: string) => str.toLowerCase().trim().replace(/[.,!?]/g, '');
  
  const normalizedUser = normalize(userAnswer);
  const normalizedCorrect = normalize(correctAnswer);

  // Exact match
  if (normalizedUser === normalizedCorrect) {
    return true;
  }

  // Fuzzy matching for listen & type exercises (allow small typos)
  const distance = leven(normalizedUser, normalizedCorrect);
  const maxLength = Math.max(normalizedUser.length, normalizedCorrect.length);
  
  // Allow 1-2 character differences depending on word length
  const tolerance = maxLength < 5 ? 1 : 2;
  
  return distance <= tolerance;
};

const updateWordProgress = async (userId: number, wordId: number, quality: number) => {
  const userWord = await prisma.userWord.findUnique({
    where: {
      userId_wordId: {
        userId,
        wordId
      }
    }
  });

  if (!userWord) return;

  // SM-2 calculation
  let newEaseFactor = userWord.easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  if (newEaseFactor < 1.3) newEaseFactor = 1.3;

  let newRepetitions = quality >= 3 ? userWord.repetitions + 1 : 0;
  let newInterval = quality >= 3 
    ? (newRepetitions === 1 ? 1 : newRepetitions === 2 ? 6 : Math.round(userWord.interval * newEaseFactor))
    : 1;

  const nextReviewDate = new Date();
  nextReviewDate.setDate(nextReviewDate.getDate() + newInterval);

  await prisma.userWord.update({
    where: { id: userWord.id },
    data: {
      easeFactor: newEaseFactor,
      interval: newInterval,
      repetitions: newRepetitions,
      nextReviewDate,
      lastReviewedAt: new Date(),
      masteryLevel: Math.min(userWord.masteryLevel + 1, 10)
    }
  });
};

const checkAchievements = async (userId: number) => {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    include: { userAchievements: true }
  });

  if (!user) return;

  const achievements = await prisma.achievement.findMany();

  for (const achievement of achievements) {
    // Skip if already unlocked
    if (user.userAchievements.some(ua => ua.achievementId === achievement.id)) {
      continue;
    }

    let unlocked = false;

    switch (achievement.type) {
      case 'streak':
        unlocked = user.streak >= achievement.threshold;
        break;
      case 'words_learned':
        const wordsLearned = await prisma.userWord.count({
          where: { userId, masteryLevel: { gte: 3 } }
        });
        unlocked = wordsLearned >= achievement.threshold;
        break;
      case 'xp':
        unlocked = user.xp >= achievement.threshold;
        break;
      case 'exercises':
        const exerciseCount = await prisma.exerciseSession.count({
          where: { userId }
        });
        unlocked = exerciseCount >= achievement.threshold;
        break;
    }

    if (unlocked) {
      await prisma.userAchievement.create({
        data: {
          userId,
          achievementId: achievement.id
        }
      });
    }
  }
};
