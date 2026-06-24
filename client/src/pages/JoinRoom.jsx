import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getRoom } from '../services/roomService';

const JoinRoom = () => {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleJoin = async (e) => {
    e.preventDefault();
    if (code.trim().length !== 6) {
      setError('Room code must be 6 characters.');
      return;
    }
    
    try {
      setLoading(true);
      setError('');
      // Just check if room exists
      await getRoom(code.trim());
      navigate(`/play/${code.trim().toUpperCase()}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Room not found.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen px-4">
      <div className="w-full max-w-sm">
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-8 shadow-2xl text-center">
          <h1 className="text-2xl font-bold text-white mb-2">Join Quiz</h1>
          <p className="text-[var(--color-muted)] text-sm mb-6">Enter the 6-digit room code from your host.</p>
          
          <form onSubmit={handleJoin}>
            <div className="mb-6">
              <input
                type="text"
                placeholder="XXXXXX"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                maxLength={6}
                className="w-full text-center text-4xl font-mono tracking-widest py-4 bg-black/20 border border-[var(--color-border)] rounded-xl text-white focus:outline-none focus:border-[var(--color-primary)] transition-colors"
              />
              {error && <p className="text-red-400 text-sm mt-2 text-left">{error}</p>}
            </div>
            
            <button
              type="submit"
              disabled={loading || code.length !== 6}
              className="w-full px-6 py-3 rounded-xl text-white font-semibold transition-all duration-200 hover:opacity-90 disabled:opacity-50"
              style={{ background: 'linear-gradient(135deg, var(--color-primary), #9333ea)' }}
            >
              {loading ? 'Joining...' : 'Join Game'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default JoinRoom;
