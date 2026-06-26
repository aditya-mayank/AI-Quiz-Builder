import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore';
import { useSocket } from '../hooks/useSocket';
import { useToast } from '../components/Toast';
import { IconUsers, IconClock } from '../components/Icons';

const HostLobby = () => {
  const { roomCode } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const socket = useSocket();
  const toast = useToast();
  const [players, setPlayers] = useState([]);
  const [startTime, setStartTime] = useState(null);
  const [timeLeft, setTimeLeft] = useState('');

  useEffect(() => {
    socket.connect();
    socket.emit('join_room', { roomCode, user, isHost: true });

    const handleJoined = ({ scheduledStartTime, players: initPlayers }) => {
      if (scheduledStartTime) setStartTime(scheduledStartTime);
      if (initPlayers) setPlayers(initPlayers);
    };

    const handleStateUpdate = (state) => {
      setPlayers(state.players);
    };

    const handleContestStarted = () => {
      toast.success('Contest launched automatically! You are now competing as a participant.', 'Contest Started');
      navigate(`/play/${roomCode}?host=true`);
    };

    const handleError = (err) => {
      toast.error(err.message, 'Session Termination');
      navigate('/dashboard');
    };

    socket.on('room_joined', handleJoined);
    socket.on('room_state_update', handleStateUpdate);
    socket.on('contest_started', handleContestStarted);
    socket.on('error', handleError);

    return () => {
      socket.off('room_joined', handleJoined);
      socket.off('room_state_update', handleStateUpdate);
      socket.off('contest_started', handleContestStarted);
      socket.off('error', handleError);
    };
  }, [roomCode, user, socket, navigate, toast]);

  useEffect(() => {
    if (!startTime) return;
    const interval = setInterval(() => {
      const diff = Math.max(0, Math.floor((startTime - Date.now()) / 1000));
      const m = Math.floor(diff / 60).toString().padStart(2, '0');
      const s = (diff % 60).toString().padStart(2, '0');
      setTimeLeft(`${m}:${s}`);
      if (diff === 0) clearInterval(interval);
    }, 1000);
    return () => clearInterval(interval);
  }, [startTime]);

  const handleCancelContest = () => {
    if (window.confirm('Are you sure you want to cancel this scheduled assessment? All waiting participants will be disconnected.')) {
      socket.emit('cancel_quiz', { roomCode });
      navigate('/dashboard');
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen px-4 py-10">
      <div className="w-full max-w-2xl text-center">

        {/* Header */}
        <div className="mb-6">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold tracking-wider uppercase mb-4" style={{ background: 'rgba(124,58,237,0.1)', color: 'var(--color-primary)', border: '1px solid rgba(124,58,237,0.25)' }}>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Scheduled Tournament Arena
          </div>
          <p className="text-[var(--color-muted)] text-xs uppercase tracking-widest font-semibold mb-1">
            Session Access Identifier
          </p>
        </div>

        {/* Room Code */}
        <div className="text-6xl sm:text-7xl font-mono font-extrabold text-white mb-6 tracking-[0.3em] py-6 rounded-2xl border relative overflow-hidden" style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
          <div className="absolute inset-0 opacity-5 pointer-events-none" style={{ background: 'linear-gradient(135deg, var(--color-primary) 0%, transparent 50%, var(--color-accent) 100%)' }} />
          <span className="relative pl-[0.3em]">{roomCode}</span>
        </div>

        {/* Automated Countdown Card */}
        {startTime && (
          <div className="mb-8 p-6 rounded-2xl border bg-black/30 flex flex-col sm:flex-row items-center justify-between gap-4 text-left" style={{ borderColor: 'var(--color-primary)' }}>
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-xl bg-[var(--color-primary)]/20 text-[var(--color-primary)]">
                <IconClock size={24} />
              </div>
              <div>
                <p className="text-xs uppercase text-[var(--color-muted)] font-semibold">Contest Auto-Launch Countdown</p>
                <p className="text-2xl font-mono font-bold text-white mt-0.5">{timeLeft || 'Starting...'}</p>
              </div>
            </div>
            <p className="text-xs text-[var(--color-muted)] max-w-[220px] leading-tight">
              When countdown expires, the contest launches automatically. You will compete directly as a participant.
            </p>
          </div>
        )}

        {/* Participants */}
        <div className="mb-8 text-left bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight">Registered Participants</h2>
              <p className="text-xs text-[var(--color-muted)] mt-0.5">
                {players.length === 0 ? 'Awaiting incoming connections from public lobby feed...' : `${players.length} participant${players.length !== 1 ? 's' : ''} synchronized`}
              </p>
            </div>
            <button
              onClick={handleCancelContest}
              className="w-full sm:w-auto px-6 py-3 rounded-xl text-rose-400 font-semibold text-xs uppercase tracking-wider transition-all duration-200 border border-rose-500/30 hover:bg-rose-500/10 active:scale-[0.98]"
            >
              Cancel Contest ✕
            </button>
          </div>
          
          {players.length === 0 ? (
            <div className="text-center py-12 flex flex-col items-center justify-center border border-dashed rounded-xl bg-black/10" style={{ borderColor: 'var(--color-border)' }}>
              <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-3 bg-white/5 text-[var(--color-muted)]">
                <IconUsers size={24} />
              </div>
              <p className="text-sm font-medium text-white mb-1">Lobby Empty</p>
              <p className="text-xs text-[var(--color-muted)] max-w-sm">
                Participants will appear here in real-time as they connect via the public feed or room PIN.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {players.map((p) => (
                <div key={p.socketId} className="flex items-center gap-2.5 p-3 rounded-xl border bg-black/20" style={{ borderColor: 'var(--color-border)' }}>
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs uppercase shrink-0" style={{ background: 'var(--color-primary)', color: 'white' }}>
                    {p.username.charAt(0)}
                  </div>
                  <span className="text-xs font-medium text-white truncate">{p.username}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default HostLobby;
