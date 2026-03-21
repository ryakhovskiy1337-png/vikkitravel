/**
 * SuperMemo 2 (SM-2) Algorithm Implementation
 * 
 * This algorithm calculates the optimal interval for spaced repetition
 * based on the user's performance rating.
 */

interface SM2Result {
  easeFactor: number;
  interval: number;
  repetitions: number;
  nextReviewDate: Date;
}

/**
 * Calculate the next review interval using SM-2 algorithm
 * 
 * @param easeFactor - Current ease factor (default 2.5)
 * @param interval - Current interval in days
 * @param repetitions - Number of successful repetitions
 * @param quality - Rating from 0-4 (0=Forgot, 1=Hard, 2=Normal, 3=Easy, 4=Very Easy)
 * @returns New SM-2 parameters and next review date
 */
export const calculateSM2Interval = (
  easeFactor: number,
  interval: number,
  repetitions: number,
  quality: number
): SM2Result => {
  let newEaseFactor = easeFactor;
  let newRepetitions = repetitions;
  let newInterval = interval;

  // Update ease factor based on quality
  // Formula: EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
  newEaseFactor = easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
  
  // Ensure ease factor doesn't go below 1.3
  if (newEaseFactor < 1.3) {
    newEaseFactor = 1.3;
  }

  // If quality is low (forgot), reset repetitions and interval
  if (quality < 3) {
    newRepetitions = 0;
    newInterval = 1;
  } else {
    // Increment repetitions
    newRepetitions = repetitions + 1;
    
    // Calculate new interval
    if (newRepetitions === 1) {
      newInterval = 1;
    } else if (newRepetitions === 2) {
      newInterval = 6;
    } else {
      newInterval = Math.round(interval * newEaseFactor);
    }
  }

  // Calculate next review date
  const nextReviewDate = new Date();
  nextReviewDate.setDate(nextReviewDate.getDate() + newInterval);

  return {
    easeFactor: newEaseFactor,
    interval: newInterval,
    repetitions: newRepetitions,
    nextReviewDate
  };
};

/**
 * Get words that are due for review
 * Groups words by priority based on how overdue they are
 */
export interface WordPriority {
  wordId: number;
  priority: 'overdue' | 'due_today' | 'upcoming';
  daysOverdue: number;
}

export const prioritizeWords = (words: Array<{
  id: number;
  nextReviewDate: Date;
}>): WordPriority[] => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  
  return words.map(word => {
    const reviewDate = new Date(word.nextReviewDate);
    const reviewDay = new Date(reviewDate.getFullYear(), reviewDate.getMonth(), reviewDate.getDate());
    const diffTime = reviewDay.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    let priority: 'overdue' | 'due_today' | 'upcoming';
    if (diffDays < 0) {
      priority = 'overdue';
    } else if (diffDays === 0) {
      priority = 'due_today';
    } else {
      priority = 'upcoming';
    }
    
    return {
      wordId: word.id,
      priority,
      daysOverdue: Math.abs(diffDays)
    };
  }).sort((a, b) => {
    // Sort by priority: overdue first, then due today, then upcoming
    const priorityOrder = { overdue: 0, due_today: 1, upcoming: 2 };
    if (priorityOrder[a.priority] !== priorityOrder[b.priority]) {
      return priorityOrder[a.priority] - priorityOrder[b.priority];
    }
    // Within same priority, sort by days overdue/remaining
    return b.daysOverdue - a.daysOverdue;
  });
};
