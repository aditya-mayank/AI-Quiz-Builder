import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getRoom, getPublicRooms, registerForRoom, unregisterFromRoom } from '../services/roomService';
import useAuthStore from '../store/useAuthStore';
import { useToast } from '../components/Toast';
import { IconGamepad, IconSearch, IconClock, IconUsers, IconSparkles } from '../components/Icons';
import { useSocket } from '../hooks/useSocket';

const JoinRoom = () => {
  const { user } = useAuthStore();
  const socket = useSocket();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [publicRooms, setPublicRooms] = useState([]);
  const [searchTopic, setSearchTopic] = useState('');
  const [timeFilter, setTimeFilter] = useState('all'); // 'all' | 'soon' | 'today'
  const [fetchingFeed, setFetchingFeed] = useState(true);
  const navigate = useNavigate();
  const toast = useToast();

  const fetchFeed = async () => {
    try {
      setFetchingFeed(true);
      const res = await getPublicRooms({ topic: searchTopic, filter: timeFilter });
      setPublicRooms(res.data.data || []);
    } catch (err) {
      console.error('Feed error:', err);
    } finally {
      setFetchingFeed(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchFeed();
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTopic, timeFilter]);

  const handleJoin = async (e, customCode) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    const targetCode = (customCode || code).trim().toUpperCase();
    if (targetCode.length !== 6) {
      toast.error('Session access code must be exactly 6 characters.', 'Invalid Identifier');
      return;
    }
    
    try {
      setLoading(true);
      await getRoom(targetCode);
      navigate(`/play/${targetCode}`);
    } catch (err) {
      const msg = err.response?.data?.error || 'Active session room not found. Check credentials.';
      toast.error(msg, 'Connection Failure');
    } finally {
      setLoading(false);
    }
  };

  const handleActionRegister = async (e, rCode) => {
    e.stopPropagation();
    if (!user) {
      toast.error('Please log in to register for assessments.', 'Authentication Required');
      return;
    }
    try {
      await registerForRoom(rCode);
      toast.success('Successfully registered! You are listed in the arena roster.', 'Registration Confirmed');
      fetchFeed();
    } catch (err) {
      toast.error('Failed to register for assessment.', 'Action Error');
    }
  };

  const handleActionUnregister = async (e, rCode) => {
    e.stopPropagation();
    try {
      await unregisterFromRoom(rCode);
      toast.info('Registration canceled.', 'Unregistered');
      fetchFeed();
    } catch (err) {
      toast.error('Failed to cancel registration.', 'Action Error');
    }
  };

  const handleActionCancelQuiz = (e, rCode) => {
    e.stopPropagation();
    if (window.confirm('Are you sure you want to cancel this scheduled assessment? All waiting participants will be disconnected.')) {
      socket.connect();
      socket.emit('cancel_quiz', { roomCode: rCode });
      toast.success('Scheduled assessment canceled.', 'Quiz Canceled');
      setPublicRooms(prev => prev.filter(r => r.roomCode !== rCode));
    }
  };

  const formatStartTime = (iso) => {
    if (!iso) return 'Live Now';
    const d = new Date(iso);
    const diffMins = Math.floor((d - Date.now()) / 60000);
    if (diffMins <= 0) return 'Launching...';
    if (diffMins < 60) return `Starts in ${diffMins}m`;
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="min-h-screen px-4 py-10 max-w-5xl mx-auto flex flex-col gap-10">
      
      {/* ── Top PIN Entry Card ───────────────────────────────────────────── */}
      <div className="w-full max-w-md mx-auto bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-8 shadow-2xl text-center">
        <div className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-4 text-[var(--color-primary)] bg-[var(--color-primary)]/10 border border-[var(--color-primary)]/20">
          <IconGamepad size={24} />
        </div>
        <h1 className="text-2xl font-bold text-white tracking-tight mb-1">Direct Session PIN</h1>
        <p className="text-[var(--color-muted)] text-xs mb-6 leading-relaxed">
          Have a 6-character tournament code? Enter it below.
        </p>
        
        <form onSubmit={(e) => handleJoin(e)}>
          <input
            type="text"
            placeholder="XXXXXX"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))}
            maxLength={6}
            className="w-full text-center text-3xl font-mono tracking-[0.3em] pl-[0.3em] py-4 rounded-xl text-white focus:outline-none transition-all duration-200 mb-4 font-bold bg-black/30 border border-[var(--color-border)] focus:border-[var(--color-primary)]"
          />
          <button
            type="submit"
            disabled={loading || code.length !== 6}
            className="w-full py-3.5 rounded-xl font-bold text-sm text-white transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg flex items-center justify-center gap-2 bg-[var(--color-primary)] hover:opacity-90"
          >
            {loading ? 'Validating Session...' : 'Enter Tournament Arena'}
          </button>
        </form>
      </div>

      {/* ── Public Feed Section ──────────────────────────────────────────── */}
      <div className="flex flex-col gap-6">
        
        {/* Section Header & Filters */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[var(--color-border)] pb-6">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-xl font-bold text-white tracking-tight">Public Tournament Feed</h2>
              <span className="text-xs px-2 py-0.5 rounded-full font-mono bg-[var(--color-primary)]/10 text-[var(--color-primary)] border border-[var(--color-primary)]/20">
                {publicRooms.length} Active
              </span>
            </div>
            <p className="text-xs text-[var(--color-muted)] mt-1">
              Discover public scheduled assessments and register as an arena combatant.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Search Input */}
            <div className="relative flex-1 sm:w-64">
              <IconSearch size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--color-muted)]" />
              <input
                type="text"
                placeholder="Search topic keywords..."
                value={searchTopic}
                onChange={(e) => setSearchTopic(e.target.value)}
                className="w-full text-xs pl-9 pr-4 py-2.5 rounded-xl text-white placeholder-[var(--color-muted)] focus:outline-none bg-[var(--color-surface)] border border-[var(--color-border)] focus:border-[var(--color-primary)]"
              />
            </div>

            {/* Time Filter Pills */}
            <div className="flex bg-[var(--color-surface)] p-1 rounded-xl border border-[var(--color-border)] text-xs font-semibold">
              <button
                onClick={() => setTimeFilter('all')}
                className={`px-3 py-1.5 rounded-lg transition-all ${timeFilter === 'all' ? 'bg-[var(--color-primary)] text-white' : 'text-[var(--color-muted)] hover:text-white'}`}
              >
                All
              </button>
              <button
                onClick={() => setTimeFilter('soon')}
                className={`px-3 py-1.5 rounded-lg transition-all ${timeFilter === 'soon' ? 'bg-[var(--color-primary)] text-white' : 'text-[var(--color-muted)] hover:text-white'}`}
              >
                Next 30 Minutes
              </button>
            </div>
          </div>
        </div>

        {/* Room Feed Grid */}
        {fetchingFeed ? (
          <div className="text-center py-20 text-[var(--color-muted)] text-xs font-mono animate-pulse">
            Synchronizing active public sessions...
          </div>
        ) : publicRooms.length === 0 ? (
          <div className="text-center py-16 bg-[var(--color-surface)]/50 border border-[var(--color-border)] rounded-2xl p-8">
            <p className="text-sm font-medium text-white">No scheduled assessments found</p>
            <p className="text-xs text-[var(--color-muted)] mt-1">Try adjusting your topic search or scheduling filter above.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {publicRooms.map((room) => {
              const startBadge = formatStartTime(room.scheduledStartTime);
              const isStartingSoon = startBadge.includes('Starts in') || startBadge === 'Launching...';
              const isRegistered = room.players?.some(p => (p._id || p) === user?._id || p.username === user?.username);
              const isMyHostedRoom = user && (
                (room.hostId?._id || room.hostId)?.toString() === (user._id || user.id)?.toString() ||
                room.hostId?.username === user.username
              );
              
              return (
                <div
                  key={room.roomCode}
                  onClick={(e) => handleJoin(e, room.roomCode)}
                  className="p-5 rounded-2xl border bg-black/20 hover:bg-black/40 border-[var(--color-border)] hover:border-[var(--color-primary)] transition-all cursor-pointer flex flex-col justify-between gap-4 group"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      {isMyHostedRoom ? (
                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30 tracking-wider uppercase">
                          MY HOSTED ARENA
                        </span>
                      ) : (
                        <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-white/5 text-[var(--color-primary)] border border-white/5">
                          PIN: {room.roomCode}
                        </span>
                      )}
                      <span className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1 ${
                        isStartingSoon ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' : 'bg-emerald-500/10 text-emerald-400'
                      }`}>
                        <IconClock size={12} />
                        {startBadge}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-white group-hover:text-[var(--color-primary)] transition-colors line-clamp-2 leading-snug">
                      {room.topic || 'General Knowledge Assessment'}
                    </h3>
                  </div>

                  <div className="flex flex-col gap-3 pt-3 border-t border-white/5">
                    <div className="flex items-center justify-between text-xs text-[var(--color-muted)]">
                      <span className="truncate max-w-[140px]">Host: {room.hostId?.username || 'Instructor'}</span>
                      <span className="flex items-center gap-1 text-white font-medium">
                        <IconUsers size={14} className="text-[var(--color-primary)]" />
                        {room.players?.length || 0} Combatants
                      </span>
                    </div>
                    <div className="flex gap-2">
                      {isMyHostedRoom ? (
                        <>
                          <button
                            onClick={(e) => { e.stopPropagation(); navigate(`/host/lobby/${room.roomCode}`); }}
                            className="flex-1 py-2 rounded-xl text-xs font-bold text-white bg-purple-600 hover:bg-purple-500 transition-all text-center shadow"
                          >
                            Host Lobby
                          </button>
                          <button
                            onClick={(e) => handleActionCancelQuiz(e, room.roomCode)}
                            className="py-2 px-3 rounded-xl text-xs font-semibold text-rose-400 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 transition-all"
                          >
                            Cancel Quiz
                          </button>
                        </>
                      ) : isRegistered ? (
                        <>
                          <button
                            onClick={(e) => handleJoin(e, room.roomCode)}
                            className="flex-1 py-2 rounded-xl text-xs font-bold text-white bg-[var(--color-primary)] hover:opacity-90 transition-all text-center shadow"
                          >
                            Enter Arena
                          </button>
                          <button
                            onClick={(e) => handleActionUnregister(e, room.roomCode)}
                            className="py-2 px-3 rounded-xl text-xs font-semibold text-rose-400 bg-rose-500/10 border border-rose-500/20 hover:bg-rose-500/20 transition-all"
                          >
                            Cancel
                          </button>
                        </>
                      ) : (
                        <button
                          onClick={(e) => handleActionRegister(e, room.roomCode)}
                          className="w-full py-2 rounded-xl text-xs font-bold text-white bg-white/10 hover:bg-[var(--color-primary)] transition-all text-center border border-white/10"
                        >
                          Register for Arena
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default JoinRoom;
