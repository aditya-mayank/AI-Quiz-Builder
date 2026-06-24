import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore';
import { useSocket } from '../hooks/useSocket';

const LiveQuiz = () => {
  const { roomCode } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const socket = useSocket();

  // Component States
  const [gameState, setGameState] = useState('waiting'); // waiting, playing, time_up, finished
  const [players, setPlayers] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [correctAnswer, setCorrectAnswer] = useState(null);
  const [explanation, setExplanation] = useState('');
  
  // Am I the host? (In a real app, we might check DB, but we can infer from user ID if needed, 
  // or just render the "Next Question" button if we are the one who triggered start.
  // Actually, we can check if our socket is the host socket, but a simpler way for MVP:
  // We can pass `isHost: false` for participants when joining.
  const [isHost, setIsHost] = useState(false);

  useEffect(() => {
    socket.connect();
    // Participant joining
    socket.emit('join_room', { roomCode, user, isHost: false });

    const handleStateUpdate = (state) => {
      setPlayers(state.players);
      if (state.status === 'finished') {
        setGameState('finished');
      }
    };

    const handleNewQuestion = (data) => {
      setGameState('playing');
      setCurrentQuestion(data);
      setTimeRemaining(data.timeRemaining);
      setSelectedAnswer(null);
      setCorrectAnswer(null);
      setExplanation('');
    };

    const handleTimeUp = (data) => {
      setGameState('time_up');
      setCorrectAnswer(data.correctAnswer);
      setExplanation(data.explanation);
      setPlayers(data.leaderboard);
      setTimeRemaining(0);
    };

    const handleError = (err) => {
      // If error (e.g., host hasn't opened room yet), we might want to redirect
      // but for MVP if it's "Host hasn't opened room yet", we just alert and go back.
      if (err.message.includes("already finished")) {
        alert(err.message);
        navigate('/dashboard');
      }
    };

    socket.on('room_state_update', handleStateUpdate);
    socket.on('new_question', handleNewQuestion);
    socket.on('time_up', handleTimeUp);
    socket.on('error', handleError);

    // Local countdown timer
    const timerInterval = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) return 0;
        return prev - 1;
      });
    }, 1000);

    return () => {
      socket.off('room_state_update', handleStateUpdate);
      socket.off('new_question', handleNewQuestion);
      socket.off('time_up', handleTimeUp);
      socket.off('error', handleError);
      clearInterval(timerInterval);
    };
  }, [roomCode, user, socket, navigate]);

  const handleAnswerClick = (option) => {
    if (selectedAnswer || gameState !== 'playing') return;
    setSelectedAnswer(option);
    socket.emit('submit_answer', { roomCode, answer: option });
  };

  const handleNextQuestion = () => {
    socket.emit('next_question', { roomCode });
  };

  // ── Render ──────────────────────────────────────────────────────────

  if (gameState === 'waiting') {
    return (
      <div className="flex items-center justify-center min-h-screen px-4">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-white mb-4">Waiting for host to start...</h2>
          <p className="text-[var(--color-muted)]">Room Code: <span className="font-mono text-white">{roomCode}</span></p>
          <div className="mt-8 animate-pulse text-[var(--color-primary)] text-4xl">...</div>
        </div>
      </div>
    );
  }

  if (gameState === 'finished') {
    return (
      <div className="flex items-center justify-center min-h-screen px-4 py-12">
        <div className="w-full max-w-3xl text-center">
          <h1 className="text-5xl font-bold text-white mb-10">Final Leaderboard</h1>
          <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-6">
            {players.map((p, index) => (
              <div key={p.socketId} className="flex justify-between items-center p-4 border-b border-[var(--color-border)] last:border-0">
                <span className="text-xl font-bold text-[var(--color-muted)]">#{index + 1}</span>
                <span className="text-xl font-medium text-white flex-1 text-left ml-6">{p.username}</span>
                <span className="text-xl font-bold text-[var(--color-primary)]">{p.score}</span>
              </div>
            ))}
          </div>
          <button
            onClick={() => navigate('/dashboard')}
            className="mt-10 px-8 py-3 rounded-xl border border-[var(--color-border)] text-white hover:bg-white/5 transition-colors"
          >
            Back to Dashboard
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen px-4 py-8 max-w-5xl mx-auto">
      {/* Top Bar */}
      <div className="flex justify-between items-center mb-8">
        <div className="text-[var(--color-muted)] font-medium">
          Question {currentQuestion?.questionIndex + 1} of {currentQuestion?.totalQuestions}
        </div>
        <div className={`text-2xl font-mono font-bold px-4 py-1 rounded-lg ${timeRemaining <= 3 ? 'text-red-500 bg-red-500/10' : 'text-white bg-[var(--color-surface)]'}`}>
          00:{timeRemaining.toString().padStart(2, '0')}
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-8 flex-1">
        {/* Left: Question & Answers */}
        <div className="flex-1 flex flex-col">
          <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-8 mb-6 shadow-xl">
            <h2 className="text-2xl sm:text-3xl font-bold text-white leading-relaxed">
              {currentQuestion?.questionText}
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
            {currentQuestion?.options.map((option, idx) => {
              let btnStyle = "bg-[var(--color-surface)] border-[var(--color-border)] hover:bg-white/5";
              
              if (gameState === 'time_up') {
                if (option === correctAnswer) {
                  btnStyle = "bg-green-500/20 border-green-500 text-green-400";
                } else if (option === selectedAnswer && option !== correctAnswer) {
                  btnStyle = "bg-red-500/20 border-red-500 text-red-400";
                } else {
                  btnStyle = "bg-black/20 border-[var(--color-border)] opacity-50";
                }
              } else if (selectedAnswer === option) {
                btnStyle = "bg-[var(--color-primary)] border-[var(--color-primary)] text-white";
              }

              return (
                <button
                  key={idx}
                  disabled={!!selectedAnswer || gameState === 'time_up'}
                  onClick={() => handleAnswerClick(option)}
                  className={`border-2 rounded-xl p-6 text-left text-lg font-medium transition-all duration-200 ${btnStyle} disabled:cursor-default`}
                >
                  {option}
                </button>
              );
            })}
          </div>

          {gameState === 'time_up' && (
            <div className="mt-8 p-6 bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl">
              <h3 className="text-[var(--color-primary)] font-bold mb-2">Explanation</h3>
              <p className="text-[var(--color-muted)]">{explanation}</p>
              
              {/* Note: In MVP, anyone can click next, or we could conditionally render just for Host. */}
              {/* For safety, backend verifies if socket is host Socket. */}
              <button
                onClick={handleNextQuestion}
                className="mt-6 w-full py-4 rounded-xl text-white font-bold bg-[var(--color-primary)] hover:opacity-90"
              >
                Next Question
              </button>
            </div>
          )}
        </div>

        {/* Right: Live Leaderboard */}
        <div className="w-full lg:w-80 flex flex-col gap-4">
          <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-6 h-full">
            <h3 className="text-lg font-bold text-white mb-6 uppercase tracking-wider text-center">Live Ranks</h3>
            <div className="space-y-4">
              {players.map((p, index) => (
                <div key={p.socketId} className="flex items-center justify-between p-3 rounded-lg bg-black/20 border border-[var(--color-border)]">
                  <div className="flex items-center gap-3">
                    <span className="text-[var(--color-muted)] font-mono text-sm">{index + 1}</span>
                    <span className="text-white font-medium truncate w-24">{p.username}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {gameState === 'playing' && p.hasAnswered && (
                      <span className="w-2 h-2 rounded-full bg-green-500" title="Answered"></span>
                    )}
                    <span className="text-[var(--color-primary)] font-bold">{p.score}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LiveQuiz;
