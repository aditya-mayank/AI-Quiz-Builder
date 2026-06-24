import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore';
import { useSocket } from '../hooks/useSocket';

const HostLobby = () => {
  const { roomCode } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const socket = useSocket();
  const [players, setPlayers] = useState([]);

  useEffect(() => {
    socket.connect();
    socket.emit('join_room', { roomCode, user, isHost: true });

    const handleStateUpdate = (state) => {
      setPlayers(state.players);
    };

    const handleError = (err) => {
      alert(err.message);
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
    // Navigate host to the live quiz view with host flag
    navigate(`/play/${roomCode}?host=true`);
  };

  return (
    <div className="flex items-center justify-center min-h-screen px-4">
      <div className="w-full max-w-2xl text-center">

        {/* Header */}
        <div className="mb-8">
          <div 
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium mb-6"
            style={{ background: 'rgba(124,58,237,0.15)', color: 'var(--color-primary)' }}
          >
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
            Room Open
          </div>
          <p className="text-[var(--color-muted)] text-sm uppercase tracking-widest font-semibold mb-3">
            Share this code with your players
          </p>
        </div>

        {/* Room Code */}
        <div 
          className="text-7xl font-mono font-bold text-white mb-10 tracking-[0.3em] py-8 rounded-2xl border relative overflow-hidden"
          style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
        >
          <div className="absolute inset-0 opacity-5" style={{
            background: 'linear-gradient(135deg, var(--color-primary) 0%, transparent 50%, var(--color-accent) 100%)'
          }} />
          <span className="relative">{roomCode}</span>
        </div>

        {/* Participants */}
        <div className="mb-10 text-left bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-6">
          <div className="flex justify-between items-center mb-6">
            <div>
              <h2 className="text-lg font-bold text-white">Players Joined</h2>
              <p className="text-sm text-[var(--color-muted)]">
                {players.length === 0 ? 'Waiting for players...' : `${players.length} player${players.length !== 1 ? 's' : ''} ready`}
              </p>
            </div>
            <button
              onClick={handleStartGame}
              disabled={players.length === 0}
              className="px-8 py-3 rounded-xl text-white font-bold text-sm transition-all duration-300 hover:scale-105 hover:shadow-lg disabled:opacity-40 disabled:hover:scale-100"
              style={{ 
                background: players.length > 0 
                  ? 'linear-gradient(135deg, #22c55e, #16a34a)' 
                  : 'rgba(255,255,255,0.1)',
                boxShadow: players.length > 0 ? '0 0 25px rgba(34,197,94,0.3)' : 'none',
              }}
            >
              ▶ Start Game
            </button>
          </div>
          
          {players.length === 0 ? (
            <div className="text-center py-12">
              <div className="text-5xl mb-4 opacity-30">👥</div>
              <p className="text-[var(--color-muted)] text-sm">Share the room code above to get started</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {players.map((p, i) => (
                <div 
                  key={p.socketId}
                  className="rounded-xl p-4 text-center border transition-all duration-300"
                  style={{ 
                    background: 'rgba(124,58,237,0.08)',
                    borderColor: 'rgba(124,58,237,0.2)',
                    animation: `fadeIn 0.3s ease ${i * 0.05}s both`
                  }}
                >
                  <div className="w-10 h-10 rounded-full mx-auto mb-2 flex items-center justify-center text-lg font-bold text-white"
                    style={{ background: 'linear-gradient(135deg, var(--color-primary), var(--color-accent))' }}
                  >
                    {p.username.charAt(0).toUpperCase()}
                  </div>
                  <span className="font-medium text-sm text-white block truncate">{p.username}</span>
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
