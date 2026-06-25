import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getRoom } from '../services/roomService';
import { useToast } from '../components/Toast';

const JoinRoom = () => {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  const handleJoin = async (e) => {
    e.preventDefault();
    const trimmed = code.trim().toUpperCase();
    if (trimmed.length !== 6) {
      toast.error('Room code must be exactly 6 characters.', 'Invalid Code');
      return;
    }
    
    try {
      setLoading(true);
      await getRoom(trimmed);
      navigate(`/play/${trimmed}`);
    } catch (err) {
      const msg = err.response?.data?.error || 'Room not found. Check the code and try again.';
      toast.error(msg, 'Room Not Found');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen px-4">
      <div className="w-full max-w-sm">
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-8 shadow-2xl text-center">
          <div className="text-4xl mb-4">🎮</div>
          <h1 className="text-2xl font-bold text-white mb-2">Join a Quiz</h1>
          <p className="text-[var(--color-muted)] text-sm mb-8">
            Enter the 6-digit room code from your host.
          </p>
          
          <form onSubmit={handleJoin}>
            <input
              type="text"
              placeholder="XXXXXX"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
              maxLength={6}
              autoFocus
              className="w-full text-center text-4xl font-mono tracking-[0.4em] py-5 rounded-xl text-white focus:outline-none transition-all duration-200 mb-6"
              style={{
                background: 'rgba(255,255,255,0.04)',
                border: `2px solid ${code.length === 6 ? 'var(--color-primary)' : 'var(--color-border)'}`,
              }}
            />
            
            <button
              type="submit"
              disabled={loading || code.length !== 6}
              className="w-full px-6 py-4 rounded-xl text-white font-bold transition-all duration-200 hover:opacity-90 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-40 disabled:hover:scale-100"
              style={{ background: 'linear-gradient(135deg, var(--color-primary), #9333ea)' }}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Joining...
                </span>
              ) : (
                'Join Game →'
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default JoinRoom;
