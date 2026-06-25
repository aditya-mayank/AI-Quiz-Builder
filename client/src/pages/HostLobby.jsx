import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore';
import { useSocket } from '../hooks/useSocket';
import { useToast } from '../components/Toast';
import { IconUsers } from '../components/Icons';

const HostLobby = () => {
  const { roomCode } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const socket = useSocket();
  const toast = useToast();
  const [players, setPlayers] = useState([]);

  useEffect(() => {
    socket.connect();
    socket.emit('join_room', { roomCode, user, isHost: true });

    const handleStateUpdate = (state) => {
      setPlayers(state.players);
    };

    const handleError = (err) => {
      toast.error(err.message, 'Session Termination');
      navigate('/dashboard');
    };

    socket.on('room_state_update', handleStateUpdate);
    socket.on('error', handleError);

    return () => {
      socket.off('room_state_update', handleStateUpdate);
      socket.off('error', handleError);
    };
  }, [roomCode, user, socket, navigate]);

  const handleStartGame = () => {
    socket.emit('start_quiz', { roomCode });
    navigate(`/play/${roomCode}?host=true`);
  };

  return (
    <div className="flex items-center justify-center min-h-screen px-4 py-10">
      <div className="w-full max-w-2xl text-center">

        {/* Header */}
        <div className="mb-8">
          <div 
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold tracking-wider uppercase mb-6"
            style={{ background: 'rgba(124,58,237,0.1)', color: 'var(--color-primary)', border: '1px solid rgba(124,58,237,0.25)' }}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            Lobby Active
          </div>
          <p className="text-[var(--color-muted)] text-xs uppercase tracking-widest font-semibold mb-2">
            Session Access Identifier
          </p>
        </div>

        {/* Room Code */}
        <div 
          className="text-6xl sm:text-7xl font-mono font-extrabold text-white mb-10 tracking-[0.3em] py-8 rounded-2xl border relative overflow-hidden"
          style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
        >
          <div className="absolute inset-0 opacity-5 pointer-events-none" style={{
            background: 'linear-gradient(135deg, var(--color-primary) 0%, transparent 50%, var(--color-accent) 100%)'
          }} />
          <span className="relative pl-[0.3em]">{roomCode}</span>
        </div>

        {/* Participants */}
        <div className="mb-10 text-left bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-6 sm:p-8">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight">Connected Participants</h2>
              <p className="text-xs text-[var(--color-muted)] mt-0.5">
                {players.length === 0 ? 'Awaiting incoming WebSocket client connections...' : `${players.length} participant${players.length !== 1 ? 's' : ''} synchronized`}
              </p>
            </div>
            <button
              onClick={handleStartGame}
              disabled={players.length === 0}
              className="w-full sm:w-auto px-8 py-3.5 rounded-xl text-white font-semibold text-sm transition-all duration-200 hover:opacity-95 active:scale-[0.98] disabled:opacity-30"
              style={{ 
                background: players.length > 0 
                  ? 'linear-gradient(135deg, var(--color-primary), #9333ea)' 
                  : 'rgba(255,255,255,0.05)',
                boxShadow: players.length > 0 ? '0 0 25px rgba(124,58,237,0.3)' : 'none',
              }}
            >
              Start Session →
            </button>
          </div>
          
          {players.length === 0 ? (
            <div className="text-center py-12 flex flex-col items-center justify-center border border-dashed rounded-xl bg-black/10" style={{ borderColor: 'var(--color-border)' }}>
              <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-3 bg-white/5 text-[var(--color-muted)]">
                <IconUsers size={24} />
              </div>
              <p className="text-[var(--color-muted)] text-sm font-medium">No participants connected</p>
              <p className="text-[11px] text-[var(--color-muted)] opacity-75 mt-1">Distribute the access code to begin intake.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {players.map((p, i) => (
                <div 
                  key={p.socketId}
                  className="rounded-xl p-4 text-center border transition-all duration-300"
                  style={{ 
                    background: 'rgba(124,58,237,0.04)',
                    borderColor: 'rgba(124,58,237,0.15)',
                    animation: `fadeIn 0.3s ease ${i * 0.05}s both`
                  }}
                >
                  <div className="w-10 h-10 rounded-lg mx-auto mb-2 flex items-center justify-center text-sm font-mono font-bold text-white"
                    style={{ background: 'linear-gradient(135deg, var(--color-primary), var(--color-accent))' }}
                  >
                    {p.username.charAt(0).toUpperCase()}
                  </div>
                  <span className="font-medium text-xs text-white block truncate">{p.username}</span>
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
