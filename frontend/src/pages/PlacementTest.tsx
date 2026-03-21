import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../store/app.store';
import { api } from '../api/api';

interface TestQuestion {
  wordId: number;
  level: string;
  question: string;
  options: string[];
  correctAnswer: string;
}

export default function PlacementTest() {
  const navigate = useNavigate();
  const { setUser } = useAppStore();
  const [questions, setQuestions] = useState<TestQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<{wordId: number; correct: boolean}[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    generateTest();
  }, []);

  const generateTest = async () => {
    try {
      const data = await api.exercises.generatePlacementTest();
      setQuestions(data.questions);
    } catch (error) {
      console.error('Failed to generate test:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAnswer = (option: string) => {
    const currentQ = questions[currentQuestionIndex];
    const isCorrect = option === currentQ.correctAnswer;

    const newAnswers = [...answers, { wordId: currentQ.wordId, correct: isCorrect }];
    setAnswers(newAnswers);

    // Haptic feedback
    window.Telegram?.WebApp?.HapticFeedback?.impactOccurred(isCorrect ? 'light' : 'medium');

    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
    } else {
      submitTest(newAnswers);
    }
  };

  const submitTest = async (finalAnswers: typeof answers) => {
    setSubmitting(true);
    
    try {
      // Calculate level based on correct answers per level
      const correctCount = finalAnswers.filter(a => a.correct).length;
      const totalAnswers = finalAnswers.length;
      const accuracy = correctCount / totalAnswers;

      // Determine CEFR level based on performance
      let determinedLevel = 'A1';
      
      if (accuracy >= 0.8) {
        determinedLevel = 'C1';
      } else if (accuracy >= 0.65) {
        determinedLevel = 'B2';
      } else if (accuracy >= 0.5) {
        determinedLevel = 'B1';
      } else if (accuracy >= 0.35) {
        determinedLevel = 'A2';
      }

      // Update user level (in a real app, you'd call an API endpoint)
      // For now, we'll just update the local state
      const token = localStorage.getItem('token');
      if (token) {
        // Re-authenticate to get updated user data
        const tg = window.Telegram?.WebApp;
        if (tg?.initData) {
          const response = await api.auth.telegram(tg.initData);
          setUser(response.user);
        }
      }

      navigate('/');
    } catch (error) {
      console.error('Failed to submit test:', error);
      navigate('/');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || submitting) {
    return (
      <div className="placement-test flex-center">
        <div className="text-center">
          <div className="loader"></div>
          <p>{submitting ? 'Calculating your level...' : 'Generating test...'}</p>
        </div>
      </div>
    );
  }

  const currentQ = questions[currentQuestionIndex];
  const progressPercent = ((currentQuestionIndex + 1) / questions.length) * 100;

  return (
    <div className="placement-test">
      <div className="test-header">
        <h2>Level Assessment</h2>
        <p>Determine your English level</p>
        
        <div className="test-progress">
          <div className="progress-bar">
            <div 
              className="progress-fill" 
              style={{ width: `${progressPercent}%` }}
            ></div>
          </div>
          <span>Question {currentQuestionIndex + 1} of {questions.length}</span>
        </div>
      </div>

      <div className="question-card mt-3">
        <div className="level-indicator">
          Level: {currentQ.level}
        </div>
        
        <h2 className="text-center mb-3">{currentQ.question}</h2>
        
        <div className="options-grid">
          {currentQ.options.map((option, idx) => (
            <button
              key={idx}
              className="option-btn"
              onClick={() => handleAnswer(option)}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <div className="test-hint mt-3 text-center">
        <p>Answer all questions to determine your level</p>
      </div>
    </div>
  );
}
