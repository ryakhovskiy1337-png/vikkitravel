import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/api';

interface Question {
  wordId: number;
  type: string;
  question: string;
  options?: string[];
  words?: string[];
  sentence?: string;
  correctAnswer: string;
  audioUrl?: string;
  hint?: string;
  example?: string;
}

export default function Exercise() {
  const navigate = useNavigate();
  const [sessionId, setSessionId] = useState<number | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string>('');
  const [wordOrderAnswer, setWordOrderAnswer] = useState<string[]>([]);
  const [showResult, setShowResult] = useState(false);
  const [isCorrect, setIsCorrect] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    startExerciseSession();
    setupTelegramUI();
    
    return () => {
      window.Telegram?.WebApp?.MainButton?.hide();
    };
  }, []);

  useEffect(() => {
    if (questions.length > 0 && currentQuestionIndex < questions.length) {
      updateMainButton();
    }
  }, [currentQuestionIndex, selectedAnswer, wordOrderAnswer, questions]);

  const startExerciseSession = async () => {
    try {
      const data = await api.exercises.start();
      setSessionId(data.sessionId);
      setQuestions(data.questions);
    } catch (error) {
      console.error('Failed to start exercise:', error);
    } finally {
      setLoading(false);
    }
  };

  const setupTelegramUI = () => {
    const tg = window.Telegram?.WebApp;
    if (!tg) return;

    tg.BackButton.show();
    tg.BackButton.onClick(() => {
      navigate('/');
    });
  };

  const updateMainButton = () => {
    const tg = window.Telegram?.WebApp;
    if (!tg || questions.length === 0) return;

    const currentQ = questions[currentQuestionIndex];
    
    if (showResult) {
      tg.MainButton.text = currentQuestionIndex < questions.length - 1 ? 'NEXT' : 'FINISH';
      tg.MainButton.show();
      tg.MainButton.enable();
    } else {
      let canSubmit = false;
      
      if (currentQ.type === 'MULTIPLE_CHOICE') {
        canSubmit = selectedAnswer !== '';
      } else if (currentQ.type === 'WORD_ORDER') {
        canSubmit = wordOrderAnswer.length > 0;
      }
      
      if (canSubmit) {
        tg.MainButton.text = 'CHECK';
        tg.MainButton.show();
        tg.MainButton.enable();
      } else {
        tg.MainButton.hide();
      }
    }
  };

  const handleOptionSelect = (option: string) => {
    if (showResult) return;
    setSelectedAnswer(option);
    window.Telegram?.WebApp?.HapticFeedback?.selectionChanged();
  };

  const handleWordClick = (word: string) => {
    if (showResult) return;
    
    if (wordOrderAnswer.includes(word)) {
      setWordOrderAnswer(wordOrderAnswer.filter(w => w !== word));
    } else {
      setWordOrderAnswer([...wordOrderAnswer, word]);
    }
    window.Telegram?.WebApp?.HapticFeedback?.selectionChanged();
  };

  const checkAnswer = () => {
    const currentQ = questions[currentQuestionIndex];
    let userAnswer = '';

    if (currentQ.type === 'MULTIPLE_CHOICE') {
      userAnswer = selectedAnswer;
    } else if (currentQ.type === 'WORD_ORDER') {
      userAnswer = wordOrderAnswer.join(' ');
    }

    const correct = userAnswer === currentQ.correctAnswer;
    setIsCorrect(correct);
    setShowResult(true);

    if (correct) {
      window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('success');
    } else {
      window.Telegram?.WebApp?.HapticFeedback?.notificationOccurred('error');
    }

    updateMainButton();
  };

  const nextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      setSelectedAnswer('');
      setWordOrderAnswer([]);
      setShowResult(false);
    } else {
      finishExercise();
    }
  };

  const finishExercise = async () => {
    if (!sessionId) return;

    try {
      // In a real app, you'd collect all answers and submit them
      const results = questions.map((q, i) => ({
        wordId: q.wordId,
        question: q.question,
        userAnswer: q.type === 'MULTIPLE_CHOICE' ? selectedAnswer : wordOrderAnswer.join(' '),
        correctAnswer: q.correctAnswer,
        confidence: 3
      }));

      await api.exercises.submit(sessionId, results);
      navigate('/');
    } catch (error) {
      console.error('Failed to submit exercise:', error);
      navigate('/');
    }
  };

  const renderQuestion = () => {
    if (loading || questions.length === 0) {
      return <div className="text-center">Loading...</div>;
    }

    const currentQ = questions[currentQuestionIndex];

    return (
      <div className="exercise-container">
        <div className="progress-indicator">
          <span>Question {currentQuestionIndex + 1} of {questions.length}</span>
          <div className="progress-bar">
            <div 
              className="progress-fill" 
              style={{ width: `${((currentQuestionIndex + 1) / questions.length) * 100}%` }}
            ></div>
          </div>
        </div>

        <div className="question-card mt-3">
          {currentQ.type === 'MULTIPLE_CHOICE' && (
            <>
              <h2 className="text-center mb-3">{currentQ.question}</h2>
              {currentQ.example && (
                <p className="example-text text-center mb-3">{currentQ.example}</p>
              )}
              {currentQ.audioUrl && (
                <button className="btn btn-icon mb-3" onClick={() => playAudio(currentQ.audioUrl!)}>
                  🔊 Listen
                </button>
              )}
              <div className="options-grid">
                {currentQ.options?.map((option, idx) => (
                  <button
                    key={idx}
                    className={`option-btn ${selectedAnswer === option ? 'selected' : ''} ${showResult && option === currentQ.correctAnswer ? 'correct' : ''} ${showResult && selectedAnswer === option && !isCorrect ? 'incorrect' : ''}`}
                    onClick={() => handleOptionSelect(option)}
                    disabled={showResult}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </>
          )}

          {currentQ.type === 'WORD_ORDER' && (
            <>
              <h3 className="text-center mb-3">{currentQ.question}</h3>
              <p className="hint-text text-center mb-3">Hint: {currentQ.hint}</p>
              
              <div className="answer-area mb-3">
                <div className="word-slots">
                  {wordOrderAnswer.map((word, idx) => (
                    <button key={idx} className="word-slot" onClick={() => handleWordClick(word)}>
                      {word}
                    </button>
                  ))}
                </div>
              </div>

              <div className="words-pool">
                {currentQ.words?.map((word, idx) => (
                  <button
                    key={idx}
                    className={`word-btn ${wordOrderAnswer.includes(word) ? 'used' : ''}`}
                    onClick={() => handleWordClick(word)}
                    disabled={wordOrderAnswer.includes(word)}
                  >
                    {word}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        {showResult && (
          <div className={`result-message ${isCorrect ? 'correct' : 'incorrect'}`}>
            <h3>{isCorrect ? '✅ Correct!' : '❌ Incorrect'}</h3>
            {!isCorrect && (
              <p>Correct answer: {currentQ.correctAnswer}</p>
            )}
          </div>
        )}

        {!showResult && currentQ.type === 'MULTIPLE_CHOICE' && selectedAnswer && (
          <button className="btn btn-primary btn-block mt-3" onClick={checkAnswer}>
            Check Answer
          </button>
        )}

        {showResult && (
          <button className="btn btn-primary btn-block mt-3" onClick={nextQuestion}>
            {currentQuestionIndex < questions.length - 1 ? 'Next Question' : 'Finish'}
          </button>
        )}
      </div>
    );
  };

  const playAudio = (url: string) => {
    const audio = new Audio(url);
    audio.play();
    window.Telegram?.WebApp?.HapticFeedback?.impactOccurred('light');
  };

  return renderQuestion();
}
