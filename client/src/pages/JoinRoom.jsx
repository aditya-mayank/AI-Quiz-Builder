import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getRoom } from '../services/roomService';
import { useToast } from '../components/Toast';
import { IconGamepad } from '../components/Icons';

const JoinRoom = () => {
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const toast = useToast();

  const handleJoin = async (e) => {
    e.preventDefault();
    const trimmed = code.trim().toUpperCase();
    if (trimmed.length !== 6) {
      toast.error('Session access code must be exactly 6 characters.', 'Invalid Identifier');
      return;
    }
    
    try {
      setLoading(true);
      await getRoom(trimmed);
      navigate(`/play/${trimmed}`);
    } catch (err) {
      const msg = err.response?.data?.error || 'Active session room not found. Check credentials.';
      toast.error(msg, 'Connection Failure');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen px-4 py-10">
      <div className="w-full max-w-sm">
        <div className="bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-8 shadow-2xl text-center">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-5 text-[var(--color-primary)] bg-[var(--color-primary)]/10 border border-[var(--color-primary)]/20">
            <IconGamepad size={24} />
          </div>
          <h1 className="text-2xl font-bold text-white tracking-tight mb-2">Connect Session</h1>
          <p className="text-[var(--color-muted)] text-xs sm:text-sm mb-8 leading-relaxed">
            Enter the 6-character room access code provided by your session host.
          </p>
          
          <form onSubmit={handleJoin}>
            <input
              type="text"
              placeholder="XXXXXX"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
              maxLength={6}
              autoFocus
              className="w-full text-center text-4xl font-mono tracking-[0.3em] pl-[0.3em] py-5 rounded-xl text-white focus:outline-none transition-all duration-200 mb-6 font-bold"
              style={{
                background: 'rgba(0,0,0,0.25)',
                border: `2px solid ${code.length === 6 ? 'var(--color-primary)' : 'var(--color-border)'}`,
              }}
            />
            
            <button
              type="submit"
              disabled={loading || code.length !== 6}
              className="w-full px-6 py-4 rounded-xl text-white font-semibold text-sm transition-all duration-200 hover:opacity-95 active:scale-[0.98] disabled:opacity-30"
              style={{ background: 'linear-gradient(135deg, var(--color-primary), #9333ea)' }}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  Synchronizing...
                </span>
              ) : (
                'Connect to Session →'
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default JoinRoom;
