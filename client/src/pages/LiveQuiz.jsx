import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore';
import { useSocket } from '../hooks/useSocket';
import { useToast } from '../components/Toast';

const OPTION_LABELS = ['A', 'B', 'C', 'D'];
const OPTION_COLORS = [
  { bg: 'rgba(239,68,68,0.12)',  border: 'rgba(239,68,68,0.35)',  activeBg: 'rgba(239,68,68,0.3)',  activeBorder: '#ef4444', label: '#ef4444' },
  { bg: 'rgba(59,130,246,0.12)', border: 'rgba(59,130,246,0.35)', activeBg: 'rgba(59,130,246,0.3)', activeBorder: '#3b82f6', label: '#3b82f6' },
  { bg: 'rgba(234,179,8,0.12)',  border: 'rgba(234,179,8,0.35)',  activeBg: 'rgba(234,179,8,0.3)',  activeBorder: '#eab308', label: '#eab308' },
  { bg: 'rgba(34,197,94,0.12)',  border: 'rgba(34,197,94,0.35)',  activeBg: 'rgba(34,197,94,0.3)',  activeBorder: '#22c55e', label: '#22c55e' },
];

const LiveQuiz = () => {
  const { roomCode } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const socket = useSocket();
  const isHost = searchParams.get('host') === 'true';

  const [gameState, setGameState] = useState('waiting');
  const [players, setPlayers] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(null);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [timeLimit, setTimeLimit] = useState(15);
  const [selectedAnswer, setSelectedAnswer] = useState(null);
  const [correctAnswer, setCorrectAnswer] = useState(null);
  const [explanation, setExplanation] = useState('');
  const [autoAdvanceIn, setAutoAdvanceIn] = useState(0);
  const [myScore, setMyScore] = useState(0);
  const [myAttemptId, setMyAttemptId] = useState(null);
  const [hostDisconnected, setHostDisconnected] = useState(false);
  const autoAdvanceRef = useRef(null);
  const toast = useToast();

  useEffect(() => {
    socket.connect();

    if (isHost) {
      // Host re-joins to link socket to this view
      socket.emit('join_room', { roomCode, user, isHost: true });
    } else {
      socket.emit('join_room', { roomCode, user, isHost: false });
    }

    const handleStateUpdate = (state) => {
      setPlayers(state.players);
      // Track my own score
      const me = state.players.find(p => p.username === user?.username);
      if (me) setMyScore(me.score);
    };

    const handleNewQuestion = (data) => {
      setGameState('playing');
      setCurrentQuestion(data);
      setTimeRemaining(data.timeRemaining);
      setTimeLimit(data.timeLimit || 15);
      setSelectedAnswer(null);
      setCorrectAnswer(null);
      setExplanation('');
      setAutoAdvanceIn(0);
      if (autoAdvanceRef.current) clearInterval(autoAdvanceRef.current);
    };

    const handleTimeUp = (data) => {
      setGameState('time_up');
      setCorrectAnswer(data.correctAnswer);
      setExplanation(data.explanation);
      setPlayers(data.leaderboard);
      setTimeRemaining(0);
      setAutoAdvanceIn(data.autoAdvanceIn || 5);
      
      const me = data.leaderboard.find(p => p.username === user?.username);
      if (me) setMyScore(me.score);

      // Local countdown for the auto-advance indicator
      autoAdvanceRef.current = setInterval(() => {
        setAutoAdvanceIn(prev => {
          if (prev <= 1) {
            clearInterval(autoAdvanceRef.current);
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    };

    const handleQuizFinished = (data) => {
      setGameState('finished');
      setPlayers(data.leaderboard);
      const me = data.leaderboard.find(p => p.username === user?.username);
      if (me) {
        setMyScore(me.score);
        // Get this user's attemptId for the review link
        if (data.attemptIds && data.attemptIds[me.userId]) {
          setMyAttemptId(data.attemptIds[me.userId]);
        }
      }
      if (autoAdvanceRef.current) clearInterval(autoAdvanceRef.current);
    };

    const handleAnswerAccepted = ({ answer }) => {
      setSelectedAnswer(answer);
    };

    const handleError = (err) => {
      if (err.message.includes('already finished')) {
        toast.error(err.message, 'Game Ended');
        navigate('/dashboard');
      } else {
        toast.error(err.message, 'Connection Error');
      }
    };

    const handleHostDisconnected = () => {
      setHostDisconnected(true);
      toast.warning('The host disconnected. Game is paused.', 'Host Disconnected');
    };

    const handleHostReconnected = () => {
      setHostDisconnected(false);
      toast.success('The host reconnected! Resuming the game.', 'Host Reconnected');
    };

    socket.on('room_state_update', handleStateUpdate);
    socket.on('new_question', handleNewQuestion);
    socket.on('time_up', handleTimeUp);
    socket.on('quiz_finished', handleQuizFinished);
    socket.on('answer_accepted', handleAnswerAccepted);
    socket.on('error', handleError);
    socket.on('host_disconnected', handleHostDisconnected);
    socket.on('host_reconnected', handleHostReconnected);

    // Local countdown timer (mirrors server countdown visually)
    const timerInterval = setInterval(() => {
      setTimeRemaining(prev => (prev <= 0 ? 0 : prev - 1));
    }, 1000);

    return () => {
      socket.off('room_state_update', handleStateUpdate);
      socket.off('new_question', handleNewQuestion);
      socket.off('time_up', handleTimeUp);
      socket.off('quiz_finished', handleQuizFinished);
      socket.off('answer_accepted', handleAnswerAccepted);
      socket.off('error', handleError);
      socket.off('host_disconnected', handleHostDisconnected);
      socket.off('host_reconnected', handleHostReconnected);
      clearInterval(timerInterval);
      if (autoAdvanceRef.current) clearInterval(autoAdvanceRef.current);
    };
  }, [roomCode, user, socket, navigate, isHost]);

  const handleAnswerClick = (option) => {
    if (gameState !== 'playing') return;
    // Allow changing answer — just emit again
    socket.emit('submit_answer', { roomCode, answer: option });
    setSelectedAnswer(option); // Optimistic update
  };

  const handleSkipToNext = () => {
    socket.emit('next_question', { roomCode });
  };

  // ── Timer Progress ──────────────────────────────────────────────────
  const timerPercent = timeLimit > 0 ? (timeRemaining / timeLimit) * 100 : 0;
  const timerColor = timeRemaining <= 3 ? '#ef4444' : timeRemaining <= 7 ? '#eab308' : '#22c55e';
  const circumference = 2 * Math.PI * 42;

  // ── WAITING SCREEN ──────────────────────────────────────────────────
  if (gameState === 'waiting') {
    return (
      <div className="flex items-center justify-center min-h-screen px-4">
        <div className="text-center max-w-md">
          <div className="w-24 h-24 rounded-full mx-auto mb-8 flex items-center justify-center"
            style={{ background: 'rgba(124,58,237,0.15)', border: '2px solid rgba(124,58,237,0.3)' }}
          >
            <div className="text-4xl animate-bounce">🎮</div>
          </div>
          <h2 className="text-3xl font-bold text-white mb-3">Get Ready!</h2>
          <p className="text-[var(--color-muted)] mb-2">Waiting for host to start the quiz...</p>
          <p className="text-sm text-[var(--color-muted)]">
            Room: <span className="font-mono text-white font-bold tracking-wider">{roomCode}</span>
          </p>
          <div className="mt-10 flex justify-center gap-1">
            {[0,1,2].map(i => (
              <div key={i} className="w-3 h-3 rounded-full bg-[var(--color-primary)]"
                style={{ animation: `pulse 1.4s ease-in-out ${i * 0.2}s infinite` }} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ── FINISHED SCREEN (Final Leaderboard) ─────────────────────────────
  if (gameState === 'finished') {
    const top3 = players.slice(0, 3);
    const rest = players.slice(3);
    const podiumOrder = [top3[1], top3[0], top3[2]]; // Silver, Gold, Bronze positions

    return (
      <div className="flex items-center justify-center min-h-screen px-4 py-12">
        <div className="w-full max-w-2xl text-center">
          <div className="text-5xl mb-4">🏆</div>
          <h1 className="text-4xl font-bold text-white mb-2">Game Over!</h1>
          <p className="text-[var(--color-muted)] mb-10">Final standings</p>

          {/* Podium */}
          {top3.length > 0 && (
            <div className="flex items-end justify-center gap-4 mb-10 h-52">
              {podiumOrder.map((p, visualIdx) => {
                if (!p) return <div key={visualIdx} className="w-28" />;
                const actualRank = players.indexOf(p);
                const heights = ['h-32', 'h-44', 'h-24']; // silver, gold, bronze heights
                const medals = ['🥈', '🥇', '🥉'];
                const glows = [
                  'rgba(192,192,192,0.2)', 
                  'rgba(255,215,0,0.25)', 
                  'rgba(205,127,50,0.2)'
                ];
                return (
                  <div key={p.socketId} className="flex flex-col items-center">
                    <div className="text-3xl mb-2">{medals[visualIdx]}</div>
                    <div className="text-white font-bold text-sm mb-1 truncate w-24">{p.username}</div>
                    <div className="text-[var(--color-primary)] font-bold text-lg mb-2">{p.score}</div>
                    <div 
                      className={`w-28 ${heights[visualIdx]} rounded-t-xl border border-b-0 transition-all`}
                      style={{ 
                        background: `linear-gradient(180deg, ${glows[visualIdx]} 0%, transparent 100%)`,
                        borderColor: 'var(--color-border)' 
                      }}
                    />
                  </div>
                );
              })}
            </div>
          )}

          {/* Remaining players */}
          {rest.length > 0 && (
            <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl overflow-hidden mb-8">
              {rest.map((p, index) => (
                <div key={p.socketId} className="flex justify-between items-center px-6 py-4 border-b border-[var(--color-border)] last:border-0">
                  <div className="flex items-center gap-4">
                    <span className="text-[var(--color-muted)] font-mono text-sm w-6">#{index + 4}</span>
                    <span className="text-white font-medium">{p.username}</span>
                  </div>
                  <span className="text-[var(--color-primary)] font-bold">{p.score}</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            {myAttemptId && (
              <button
                onClick={() => navigate(`/results/${myAttemptId}`)}
                className="px-8 py-3 rounded-xl text-white font-bold transition-all duration-200 hover:opacity-90"
                style={{ background: 'linear-gradient(135deg, var(--color-primary), #9333ea)' }}
              >
                📝 Review My Answers
              </button>
            )}
            <button
              onClick={() => navigate('/dashboard')}
              className="px-8 py-3 rounded-xl border border-[var(--color-border)] text-white font-medium hover:bg-white/5 transition-colors"
            >
              Back to Dashboard
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── ACTIVE GAME SCREEN (Playing + Time Up) ──────────────────────────
  return (
    <div className="flex flex-col min-h-screen px-4 py-6 max-w-6xl mx-auto relative">

      {/* Host Disconnected Overlay */}
      {hostDisconnected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(8px)' }}>
          <div className="text-center max-w-sm px-6">
            <div className="text-5xl mb-4">📡</div>
            <h2 className="text-2xl font-bold text-white mb-2">Game Paused</h2>
            <p className="text-[var(--color-muted)] text-sm">
              The host has disconnected. Waiting for them to reconnect...
            </p>
            <div className="mt-6 flex justify-center gap-1">
              {[0,1,2].map(i => (
                <div key={i} className="w-2 h-2 rounded-full bg-yellow-400"
                  style={{ animation: `pulse 1.4s ease-in-out ${i * 0.2}s infinite` }} />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Top Bar */}
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-4">
          <span className="text-[var(--color-muted)] text-sm font-medium">
            Q{currentQuestion?.questionIndex + 1}/{currentQuestion?.totalQuestions}
          </span>
          {!isHost && (
            <div className="flex items-center gap-2 px-3 py-1 rounded-full text-sm" 
              style={{ background: 'rgba(124,58,237,0.12)' }}>
              <span className="text-[var(--color-muted)]">Score:</span>
              <span className="text-white font-bold">{myScore}</span>
            </div>
          )}
        </div>

        {/* Circular Timer */}
        <div className="relative w-16 h-16 flex items-center justify-center">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 96 96">
            <circle cx="48" cy="48" r="42" fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="5" />
            <circle 
              cx="48" cy="48" r="42" fill="none" 
              stroke={timerColor} strokeWidth="5" strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference - (timerPercent / 100) * circumference}
              style={{ transition: 'stroke-dashoffset 1s linear, stroke 0.5s ease' }}
            />
          </svg>
          <span className={`absolute text-xl font-bold font-mono ${timeRemaining <= 3 ? 'text-red-500' : 'text-white'}`}>
            {timeRemaining}
          </span>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-6 flex-1">
        {/* Left: Question & Options */}
        <div className="flex-1 flex flex-col">
          {/* Question Card */}
          <div 
            className="rounded-2xl p-8 mb-6 shadow-xl border"
            style={{ 
              background: 'linear-gradient(135deg, var(--color-surface) 0%, rgba(124,58,237,0.05) 100%)',
              borderColor: 'var(--color-border)' 
            }}
          >
            <h2 className="text-2xl sm:text-3xl font-bold text-white leading-relaxed">
              {currentQuestion?.questionText}
            </h2>
          </div>

          {/* Options Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
            {currentQuestion?.options.map((option, idx) => {
              const color = OPTION_COLORS[idx] || OPTION_COLORS[0];
              let style = {};
              let extraClass = '';

              if (gameState === 'time_up') {
                if (option === correctAnswer) {
                  style = { background: 'rgba(34,197,94,0.2)', borderColor: '#22c55e' };
                  extraClass = 'ring-2 ring-green-500/30';
                } else if (option === selectedAnswer && option !== correctAnswer) {
                  style = { background: 'rgba(239,68,68,0.2)', borderColor: '#ef4444' };
                } else {
                  style = { background: 'rgba(0,0,0,0.2)', borderColor: 'var(--color-border)', opacity: 0.4 };
                }
              } else if (selectedAnswer === option) {
                style = { background: color.activeBg, borderColor: color.activeBorder };
                extraClass = 'ring-2 ring-offset-1 ring-offset-transparent';
                extraClass += ` ring-[${color.activeBorder}]`;
              } else {
                style = { background: color.bg, borderColor: color.border };
              }

              return (
                <button
                  key={idx}
                  disabled={gameState === 'time_up'}
                  onClick={() => handleAnswerClick(option)}
                  className={`border-2 rounded-xl p-5 text-left transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] disabled:cursor-default disabled:hover:scale-100 ${extraClass}`}
                  style={style}
                >
                  <div className="flex items-start gap-4">
                    <span 
                      className="w-9 h-9 rounded-lg flex items-center justify-center text-sm font-bold shrink-0"
                      style={{ 
                        background: gameState === 'time_up' 
                          ? (option === correctAnswer ? 'rgba(34,197,94,0.3)' : 'rgba(255,255,255,0.05)') 
                          : (selectedAnswer === option ? color.activeBg : 'rgba(255,255,255,0.06)'),
                        color: gameState === 'time_up'
                          ? (option === correctAnswer ? '#22c55e' : 'var(--color-muted)')
                          : (selectedAnswer === option ? color.activeBorder : color.label)
                      }}
                    >
                      {OPTION_LABELS[idx]}
                    </span>
                    <span className="text-lg font-medium text-white pt-1">{option}</span>
                  </div>
                  {/* Indicators for time_up */}
                  {gameState === 'time_up' && option === correctAnswer && (
                    <div className="mt-3 flex items-center gap-2 text-green-400 text-sm font-medium">
                      <span>✓</span> Correct Answer
                    </div>
                  )}
                  {gameState === 'time_up' && option === selectedAnswer && option !== correctAnswer && (
                    <div className="mt-3 flex items-center gap-2 text-red-400 text-sm font-medium">
                      <span>✗</span> Your Answer
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Explanation + Auto-advance */}
          {gameState === 'time_up' && (
            <div className="mt-6 p-5 rounded-xl border" style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
              <div className="flex justify-between items-start mb-3">
                <h3 className="text-[var(--color-primary)] font-bold">💡 Explanation</h3>
                <span className="text-xs text-[var(--color-muted)]">
                  Next in {autoAdvanceIn}s
                  {isHost && (
                    <button 
                      onClick={handleSkipToNext} 
                      className="ml-3 px-3 py-1 rounded-lg text-white text-xs font-medium hover:opacity-80"
                      style={{ background: 'var(--color-primary)' }}
                    >
                      Skip →
                    </button>
                  )}
                </span>
              </div>
              <p className="text-[var(--color-muted)] leading-relaxed">{explanation}</p>
              
              {/* Auto-advance progress bar */}
              <div className="mt-4 h-1 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
                <div 
                  className="h-full rounded-full transition-all duration-1000 ease-linear"
                  style={{ 
                    width: `${((5 - autoAdvanceIn) / 5) * 100}%`,
                    background: 'var(--color-primary)'
                  }}
                />
              </div>
            </div>
          )}

          {/* "You can change your answer" hint */}
          {gameState === 'playing' && selectedAnswer && (
            <div className="mt-4 text-center">
              <p className="text-[var(--color-muted)] text-xs">
                💡 You can change your answer anytime before the timer runs out
              </p>
            </div>
          )}
        </div>

        {/* Right: Live Leaderboard */}
        <div className="w-full lg:w-72 shrink-0">
          <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-5 sticky top-20">
            <h3 className="text-sm font-bold text-[var(--color-muted)] mb-4 uppercase tracking-widest text-center">
              Live Ranks
            </h3>
            <div className="space-y-2">
              {players.map((p, index) => {
                const isMe = p.username === user?.username;
                return (
                  <div 
                    key={p.socketId} 
                    className={`flex items-center justify-between p-3 rounded-xl transition-all duration-300 ${isMe ? 'ring-1' : ''}`}
                    style={{ 
                      background: isMe ? 'rgba(124,58,237,0.12)' : 'rgba(0,0,0,0.15)',
                      borderColor: isMe ? 'rgba(124,58,237,0.3)' : 'transparent',
                      ringColor: isMe ? 'rgba(124,58,237,0.3)' : 'transparent',
                    }}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-[var(--color-muted)] font-mono text-xs w-5 shrink-0">{index + 1}</span>
                      <span className={`font-medium text-sm truncate ${isMe ? 'text-[var(--color-primary)]' : 'text-white'}`}>
                        {p.username}{isMe ? ' (you)' : ''}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {gameState === 'playing' && p.hasAnswered && (
                        <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse" title="Answered" />
                      )}
                      <span className="text-[var(--color-primary)] font-bold text-sm">{p.score}</span>
                    </div>
                  </div>
                );
              })}
              {players.length === 0 && (
                <p className="text-center text-[var(--color-muted)] text-sm py-4">No players yet</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LiveQuiz;
