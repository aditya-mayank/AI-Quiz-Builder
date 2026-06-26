import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore';
import { useSocket } from '../hooks/useSocket';
import { unregisterFromRoom } from '../services/roomService';
import { useToast } from '../components/Toast';
import { IconGamepad, IconTrophy, IconMedal, IconWifiOff, IconLightbulb, IconClock } from '../components/Icons';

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
  const [scheduledTime, setScheduledTime] = useState(null);
  const [timeLeftStr, setTimeLeftStr] = useState('');
  const [launchPromptOpen, setLaunchPromptOpen] = useState(false);
  const [pendingQuestion, setPendingQuestion] = useState(null);
  const [questionDifficulty, setQuestionDifficulty] = useState('medium');
  const autoAdvanceRef = useRef(null);
  const gameStateRef = useRef('waiting');
  gameStateRef.current = gameState;
  const promptShownRef = useRef(false);
  const toast = useToast();

  useEffect(() => {
    socket.connect();

    if (isHost) {
      socket.emit('join_room', { roomCode, user, isHost: true });
    } else {
      socket.emit('join_room', { roomCode, user, isHost: false });
    }

    const handleJoined = (data) => {
      if (data.scheduledStartTime) setScheduledTime(data.scheduledStartTime);
      if (data.players) setPlayers(data.players);
      if (data.status === 'active' && data.currentQuestion) {
        setQuestionDifficulty(data.currentQuestion.difficulty || 'medium');
        setGameState('playing');
        gameStateRef.current = 'playing';
        setLaunchPromptOpen(false);
        setCurrentQuestion(data.currentQuestion);
        setTimeRemaining(data.currentQuestion.timeRemaining);
        setTimeLimit(data.currentQuestion.timeLimit || 15);
      } else if (data.status === 'reviewing' && data.currentQuestion) {
        setQuestionDifficulty(data.currentQuestion.difficulty || 'medium');
        setGameState('time_up');
        gameStateRef.current = 'time_up';
        setLaunchPromptOpen(false);
        setCurrentQuestion(data.currentQuestion);
        setCorrectAnswer(data.currentQuestion.correctAnswer);
        setExplanation(data.currentQuestion.explanation || '');
      }
    };

    const handleStateUpdate = (state) => {
      setPlayers(state.players);
      const me = state.players?.find(p => p.username === user?.username);
      if (me) setMyScore(me.score);
    };

    const handleNewQuestion = (data) => {
      setQuestionDifficulty(data.difficulty || 'medium');
      if (gameStateRef.current === 'waiting' && !launchPromptOpen) {
        setPendingQuestion(data);
        if (!promptShownRef.current) {
          promptShownRef.current = true;
          setLaunchPromptOpen(true);
        }
      } else {
        setGameState('playing');
        gameStateRef.current = 'playing';
        setLaunchPromptOpen(false);
        setCurrentQuestion(data);
        setTimeRemaining(data.timeRemaining);
        setTimeLimit(data.timeLimit || 15);
        setSelectedAnswer(data.mySelectedAnswer || null);
        setCorrectAnswer(null);
        setExplanation('');
      }
    };

    const handleContestStarted = () => {
      if (gameStateRef.current === 'waiting' && !promptShownRef.current) {
        promptShownRef.current = true;
        setLaunchPromptOpen(true);
      }
    };

    const handleTimeUp = (data) => {
      setGameState('time_up');
      gameStateRef.current = 'time_up';
      setCorrectAnswer(data.correctAnswer);
      setExplanation(data.explanation || '');
      setTimeRemaining(0);
      setAutoAdvanceIn(5);

      if (autoAdvanceRef.current) clearInterval(autoAdvanceRef.current);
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
      gameStateRef.current = 'finished';
      if (data.attemptIds && user) {
        setMyAttemptId(data.attemptIds[user._id || user.id]);
      }
      if (autoAdvanceRef.current) clearInterval(autoAdvanceRef.current);
    };

    const handleAnswerAccepted = ({ answer }) => {
      setSelectedAnswer(answer);
    };

    const handleError = (err) => {
      if (err.message?.includes('already finished')) {
        toast.error(err.message, 'Session Completed');
        navigate('/dashboard');
      } else {
        toast.error(err.message || 'Error sync', 'Sync Error');
      }
    };

    const handleHostDisconnected = () => {
      setHostDisconnected(true);
      toast.warning('The host disconnected. State frozen.', 'Host Vacant');
    };

    const handleHostReconnected = () => {
      setHostDisconnected(false);
      toast.success('The host reconnected! Resuming state execution.', 'Host Active');
    };

    socket.on('room_joined', handleJoined);
    socket.on('room_state_update', handleStateUpdate);
    socket.on('new_question', handleNewQuestion);
    socket.on('contest_started', handleContestStarted);
    socket.on('time_up', handleTimeUp);
    socket.on('quiz_finished', handleQuizFinished);
    socket.on('answer_accepted', handleAnswerAccepted);
    socket.on('error', handleError);
    socket.on('host_disconnected', handleHostDisconnected);
    socket.on('host_reconnected', handleHostReconnected);

    return () => {
      socket.off('room_joined', handleJoined);
      socket.off('room_state_update', handleStateUpdate);
      socket.off('new_question', handleNewQuestion);
      socket.off('contest_started', handleContestStarted);
      socket.off('time_up', handleTimeUp);
      socket.off('quiz_finished', handleQuizFinished);
      socket.off('answer_accepted', handleAnswerAccepted);
      socket.off('error', handleError);
      socket.off('host_disconnected', handleHostDisconnected);
      socket.off('host_reconnected', handleHostReconnected);
      if (autoAdvanceRef.current) clearInterval(autoAdvanceRef.current);
    };
  }, [roomCode, user, isHost, socket, navigate, toast]);

  useEffect(() => {
    const timerInterval = setInterval(() => {
      setTimeRemaining(prev => (prev <= 0 ? 0 : prev - 1));
      if (scheduledTime) {
        const diff = scheduledTime - Date.now();
        if (diff <= 0) {
          setTimeLeftStr('00m 00s');
          if (gameStateRef.current === 'waiting' && !promptShownRef.current) {
            promptShownRef.current = true;
            setLaunchPromptOpen(true);
          }
        } else {
          const m = Math.floor(diff / 60000).toString().padStart(2, '0');
          const s = Math.floor((diff % 60000) / 1000).toString().padStart(2, '0');
          setTimeLeftStr(`${m}m ${s}s`);
        }
      }
    }, 1000);
    return () => clearInterval(timerInterval);
  }, [scheduledTime]);

  const handleSelectOption = (optionIndex) => {
    if (gameState !== 'playing' || timeRemaining <= 0) return;
    const optionLabel = OPTION_LABELS[optionIndex];
    setSelectedAnswer(optionLabel);
    socket.emit('submit_answer', { roomCode, answer: optionLabel });
  };

  const handleSkipToNext = () => {
    socket.emit('next_question_force', { roomCode });
  };

  const handleLeaveArena = async () => {
    try {
      await unregisterFromRoom(roomCode);
    } catch (err) {}
    navigate('/join');
  };

  const timerPercent = timeLimit > 0 ? (timeRemaining / timeLimit) * 100 : 0;
  const timerColor = timeRemaining <= 3 ? '#ef4444' : timeRemaining <= 7 ? '#eab308' : '#22c55e';
  const circumference = 2 * Math.PI * 42;

  // ── WAITING SCREEN ──────────────────────────────────────────────────
  if (gameState === 'waiting') {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen px-4 py-10 relative">
        {/* Launch Prompt Modal Dialog */}
        {launchPromptOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
            <div className="bg-[var(--color-surface)] border border-[var(--color-primary)] rounded-2xl p-8 max-w-md w-full shadow-2xl text-center flex flex-col gap-6 animate-in fade-in duration-200">
              <div className="w-16 h-16 rounded-2xl bg-[var(--color-primary)]/10 text-[var(--color-primary)] border border-[var(--color-primary)]/20 flex items-center justify-center mx-auto">
                <IconGamepad size={32} />
              </div>
              <div>
                <h3 className="text-2xl font-bold text-white tracking-tight">Assessment Session Live</h3>
                <p className="text-sm text-[var(--color-muted)] mt-2 leading-relaxed">
                  The scheduled start time has arrived. The arena is active and ready for assessment submissions. Would you like to enter or leave?
                </p>
              </div>
              <div className="flex flex-col sm:flex-row gap-3 pt-2">
                <button
                  onClick={() => {
                    setLaunchPromptOpen(false);
                    setGameState('playing');
                    gameStateRef.current = 'playing';
                    if (pendingQuestion) {
                      setCurrentQuestion(pendingQuestion);
                      setTimeRemaining(pendingQuestion.timeRemaining);
                      setTimeLimit(pendingQuestion.timeLimit || 15);
                    } else {
                      socket.emit('join_room', { roomCode, user, isHost });
                    }
                  }}
                  className="flex-1 py-3.5 px-4 rounded-xl font-bold text-sm text-white transition-all bg-[var(--color-primary)] hover:opacity-90 shadow-lg"
                >
                  Join Session Now
                </button>
                <button
                  onClick={handleLeaveArena}
                  className="py-3.5 px-4 rounded-xl font-semibold text-sm text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 transition-all"
                >
                  Leave Arena
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="text-center max-w-lg w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-8 mb-6 shadow-xl">
          <div className="w-16 h-16 rounded-2xl mx-auto mb-6 flex items-center justify-center text-[var(--color-primary)] bg-[var(--color-primary)]/10 border border-[var(--color-primary)]/20 animate-pulse">
            <IconGamepad size={32} />
          </div>
          <h2 className="text-3xl font-bold text-white tracking-tight mb-2">Assessment Arena Open</h2>
          
          {/* Prominent Digital Timer Box */}
          <div className="my-6 p-6 rounded-2xl bg-black/40 border border-[var(--color-primary)]/40 flex flex-col items-center">
            <span className="text-xs uppercase tracking-widest text-[var(--color-muted)] font-semibold mb-1 flex items-center gap-1.5">
              <IconClock size={14} className="text-[var(--color-primary)]" />
              Time Remaining Until Launch
            </span>
            <span className="text-4xl sm:text-5xl font-mono font-bold text-white tracking-wider mt-1">
              {scheduledTime ? (timeLeftStr || '00m 00s') : 'Live Now'}
            </span>
          </div>

          <p className="text-xs text-[var(--color-muted)] mb-6">
            Session Access PIN: <span className="font-mono text-white font-bold tracking-wider px-2 py-0.5 bg-white/5 rounded border border-white/10 ml-1">{roomCode}</span>
          </p>

          <div className="border-t border-[var(--color-border)] pt-6 mb-6">
            <h3 className="text-xs font-semibold text-[var(--color-muted)] uppercase tracking-wider mb-4">
              Total Registered Participants: {players.length}
            </h3>
            <div className="flex flex-wrap justify-center gap-2 max-h-48 overflow-y-auto p-2">
              {players.length === 0 ? (
                <span className="text-xs text-[var(--color-muted)] italic">Awaiting participants to join...</span>
              ) : (
                players.map((p, idx) => (
                  <span key={idx} className="px-3 py-1.5 rounded-lg bg-white/5 border border-white/10 text-xs font-medium text-white flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                    {p.username}
                  </span>
                ))
              )}
            </div>
          </div>

          {/* Action Footer */}
          <div className="pt-4 border-t border-[var(--color-border)] flex justify-center">
            <button
              onClick={handleLeaveArena}
              className="py-2.5 px-6 rounded-xl text-xs font-semibold text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20 transition-all"
            >
              Cancel Registration & Leave Arena
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── FINISHED SCREEN (Final Leaderboard) ─────────────────────────────
  if (gameState === 'finished') {
    const top3 = players.slice(0, 3);
    const rest = players.slice(3);
    const podiumOrder = [top3[1], top3[0], top3[2]];

    return (
      <div className="flex items-center justify-center min-h-screen px-4 py-12">
        <div className="w-full max-w-2xl text-center">
          <div className="w-16 h-16 rounded-2xl mx-auto mb-5 flex items-center justify-center text-amber-400 bg-amber-400/10 border border-amber-500/20">
            <IconTrophy size={32} />
          </div>
          <h1 className="text-3xl font-bold text-white tracking-tight mb-1">Session Terminated</h1>
          <p className="text-[var(--color-muted)] text-sm mb-10">Final Authoritative Rankings</p>

          {/* Podium */}
          {top3.length > 0 && (
            <div className="flex items-end justify-center gap-4 mb-10 h-52">
              {podiumOrder.map((p, visualIdx) => {
                if (!p) return <div key={visualIdx} className="w-28" />;
                const heights = ['h-32', 'h-44', 'h-24'];
                const rankMap = [2, 1, 3];
                const activeRank = rankMap[visualIdx];
                const glows = [
                  'rgba(148,163,184,0.15)', 
                  'rgba(234,179,8,0.2)', 
                  'rgba(217,119,6,0.15)'
                ];
                return (
                  <div key={p.socketId} className="flex flex-col items-center">
                    <div className="mb-2">
                      <IconMedal rank={activeRank} size={28} />
                    </div>
                    <div className="text-white font-semibold text-xs mb-1 truncate max-w-[100px]">{p.username}</div>
                    <div className="text-[var(--color-primary)] font-mono font-bold text-base mb-2">{p.score}</div>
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

          {/* Rest of leaderboard */}
          {rest.length > 0 && (
            <div className="max-w-md mx-auto space-y-2 mb-10 text-left">
              {rest.map((p, i) => (
                <div key={p.socketId} className="flex justify-between items-center px-4 py-3 rounded-xl border bg-[var(--color-surface)] border-[var(--color-border)]">
                  <div className="flex items-center gap-3">
                    <span className="text-[var(--color-muted)] font-mono text-xs w-6">{i + 4}.</span>
                    <span className="text-white text-sm font-medium">{p.username}</span>
                  </div>
                  <span className="text-[var(--color-primary)] font-mono font-bold text-sm">{p.score}</span>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            {myAttemptId && (
              <button
                onClick={() => navigate(`/results/${myAttemptId}`)}
                className="px-8 py-3.5 rounded-xl text-white font-semibold text-sm transition-all duration-200 hover:opacity-95"
                style={{ background: 'linear-gradient(135deg, var(--color-primary), #9333ea)' }}
              >
                Inspect Granular Breakdown →
              </button>
            )}
            <button
              onClick={() => navigate('/dashboard')}
              className="px-8 py-3.5 rounded-xl font-medium text-sm border border-[var(--color-border)] text-[var(--color-muted)] hover:text-white transition-colors"
            >
              Return to Dashboard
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
        <div className="fixed inset-0 z-50 flex items-center justify-center" style={{ background: 'rgba(0,0,0,0.8)', backdropFilter: 'blur(8px)' }}>
          <div className="text-center max-w-sm px-6 border border-white/10 p-8 rounded-2xl bg-[#0b0f19]">
            <div className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-4 text-amber-400 bg-amber-400/10 border border-amber-500/20">
              <IconWifiOff size={24} />
            </div>
            <h2 className="text-xl font-bold text-white tracking-tight mb-2">Execution Frozen</h2>
            <p className="text-[var(--color-muted)] text-xs leading-relaxed">
              The session host disconnected. Awaiting reconnect event to resume state loop...
            </p>
            <div className="mt-6 flex justify-center gap-1.5">
              {[0,1,2].map(i => (
                <div key={i} className="w-2 h-2 rounded-full bg-amber-400"
                  style={{ animation: `pulse 1.4s ease-in-out ${i * 0.2}s infinite` }} />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Top Bar */}
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-4">
          <span className="text-[var(--color-muted)] font-mono text-xs uppercase tracking-wider">
            Item {currentQuestion?.questionIndex + 1}/{currentQuestion?.totalQuestions}
          </span>
          <span 
            className="px-2.5 py-1 rounded text-[10px] font-mono font-bold tracking-wider uppercase"
            style={{ background: 'rgba(124,58,237,0.12)', color: 'var(--color-primary)' }}
          >
            {currentQuestion?.difficulty || questionDifficulty} Tier
          </span>
        </div>

        {/* Circular Countdown Timer */}
        <div className="relative flex items-center justify-center w-14 h-14">
          <svg className="w-14 h-14 -rotate-90" viewBox="0 0 100 100">
            <circle cx="50" cy="50" r="42" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="7" />
            <circle
              cx="50" cy="50" r="42" fill="none"
              stroke={timerColor} strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference - (circumference * timerPercent) / 100}
              style={{ transition: 'stroke-dashoffset 1s linear, stroke 0.3s ease' }}
            />
          </svg>
          <span className="absolute font-mono font-bold text-sm" style={{ color: timerColor }}>
            {timeRemaining}
          </span>
        </div>
      </div>

      {/* Main Grid: Question + Leaderboard */}
      <div className="flex flex-col lg:flex-row gap-8 flex-1">

        {/* Left: Question Card */}
        <div className="flex-1 flex flex-col justify-center max-w-3xl">
          <div className="mb-8">
            <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-white leading-snug tracking-tight">
              {currentQuestion?.questionText}
            </h2>
          </div>

          {/* Options Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {currentQuestion?.options.map((option, idx) => {
              const label = OPTION_LABELS[idx];
              const isSelected = selectedAnswer === label;
              const isCorrect  = correctAnswer === label;
              const isRevealed = gameState === 'time_up';
              const col = OPTION_COLORS[idx];

              let borderCol = col.border;
              let bgCol     = col.bg;
              let extraClass = 'opacity-100 hover:scale-[1.01]';

              if (isSelected && !isRevealed) {
                borderCol  = col.activeBorder;
                bgCol      = col.activeBg;
                extraClass = 'ring-2 ring-white/20 scale-[1.01]';
              }

              if (isRevealed) {
                if (isCorrect) {
                  borderCol  = '#22c55e';
                  bgCol      = 'rgba(34,197,94,0.25)';
                  extraClass = 'ring-2 ring-emerald-500 scale-[1.01]';
                } else if (isSelected && !isCorrect) {
                  borderCol  = '#ef4444';
                  bgCol      = 'rgba(239,68,68,0.25)';
                  extraClass = 'opacity-60';
                } else {
                  extraClass = 'opacity-30';
                }
              }

              return (
                <button
                  key={idx}
                  onClick={() => handleSelectOption(idx)}
                  disabled={gameState !== 'playing' || timeRemaining <= 0}
                  className={`p-5 rounded-2xl border text-left transition-all duration-200 flex items-start gap-4 ${extraClass}`}
                  style={{ background: bgCol, borderColor: borderCol }}
                >
                  <span
                    className="w-8 h-8 rounded-lg flex items-center justify-center font-mono font-bold text-xs shrink-0 transition-colors"
                    style={{
                      background: isSelected || (isRevealed && isCorrect) ? col.activeBorder : 'rgba(255,255,255,0.1)',
                      color: isSelected || (isRevealed && isCorrect) ? 'white' : col.label,
                    }}
                  >
                    {label}
                  </span>
                  <span className="text-white font-medium text-sm sm:text-base leading-relaxed pt-1">
                    {option}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Explanation + Auto-advance */}
          {gameState === 'time_up' && (
            <div className="mt-6 p-6 rounded-2xl border" style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
              <div className="flex justify-between items-start mb-3">
                <h3 className="text-[var(--color-primary)] text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5">
                  <IconLightbulb size={16} /> Technical Rationale
                </h3>
                <span className="text-xs font-mono text-[var(--color-muted)] flex items-center">
                  Next in {autoAdvanceIn}s
                  {isHost && (
                    <button 
                      onClick={handleSkipToNext} 
                      className="ml-3 px-3 py-1 rounded-md text-white text-xs font-medium transition-opacity hover:opacity-80"
                      style={{ background: 'var(--color-primary)' }}
                    >
                      Advance →
                    </button>
                  )}
                </span>
              </div>
              <p className="text-[var(--color-muted)] text-sm leading-relaxed">{explanation}</p>
              
              <div className="mt-4 h-1 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.05)' }}>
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

          {gameState === 'playing' && selectedAnswer && (
            <div className="mt-4 text-center">
              <p className="text-[var(--color-muted)] text-xs flex items-center justify-center gap-1.5">
                <IconLightbulb size={14} className="text-[var(--color-primary)]" /> State update permitted until expiration tick.
              </p>
            </div>
          )}
        </div>

        {/* Right: Live Leaderboard */}
        <div className="w-full lg:w-72 shrink-0">
          <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-5 sticky top-20">
            <h3 className="text-xs font-bold text-[var(--color-muted)] mb-4 uppercase tracking-wider text-center">
              Synchronized Standings
            </h3>

            <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
              {players.map((p, i) => {
                const isMe = p.username === user?.username;
                return (
                  <div
                    key={p.socketId}
                    className={`flex items-center justify-between p-3 rounded-xl border transition-all duration-300 ${
                      isMe ? 'border-[var(--color-primary)] bg-white/5' : 'border-[var(--color-border)] bg-black/10'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-xs font-mono text-[var(--color-muted)] w-4 shrink-0">{i + 1}.</span>
                      <span className="text-white text-xs font-medium truncate max-w-[110px]">{p.username}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {p.hasAnswered && gameState === 'playing' && (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" title="Answer recorded" />
                      )}
                      <span className="text-[var(--color-primary)] font-mono font-bold text-xs">{p.score}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default LiveQuiz;
