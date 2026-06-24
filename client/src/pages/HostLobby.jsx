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
      if (state.status === 'active') {
        navigate(`/play/${roomCode}`);
      }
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
  };

  return (
    <div className="flex items-center justify-center min-h-screen px-4">
      <div className="w-full max-w-2xl text-center">
        <p className="text-[var(--color-muted)] text-sm uppercase tracking-widest font-semibold mb-2">
          Join at {window.location.origin}/join
        </p>
        <div 
          className="text-7xl font-mono font-bold text-white mb-10 tracking-widest py-6 rounded-2xl border"
          style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
        >
          {roomCode}
        </div>

        <div className="mb-10 text-left bg-[var(--color-surface)] border border-[var(--color-border)] rounded-xl p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-lg font-bold text-white">Participants ({players.length})</h2>
            <button
              onClick={handleStartGame}
              disabled={players.length === 0}
              className="px-6 py-2 rounded-xl text-white font-semibold text-sm transition-all duration-200 hover:opacity-90 disabled:opacity-50"
              style={{ background: 'linear-gradient(135deg, var(--color-primary), #9333ea)' }}
            >
              Start Game
            </button>
          </div>
          
          {players.length === 0 ? (
            <div className="text-center py-8 text-[var(--color-muted)]">
              Waiting for players to join...
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
              {players.map((p) => (
                <div key={p.socketId} className="bg-black/20 rounded-lg p-3 text-center border border-[var(--color-border)]">
                  <span className="font-medium text-sm text-white">{p.username}</span>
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
