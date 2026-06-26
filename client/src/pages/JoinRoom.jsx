import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { getRoom, getPublicRooms } from '../services/roomService';
import { useToast } from '../components/Toast';
import { IconGamepad, IconSearch, IconClock, IconUsers, IconSparkles } from '../components/Icons';

const JoinRoom = () => {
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
    if (e) e.preventDefault();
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
            className="w-full px-6 py-3.5 rounded-xl text-white font-semibold text-sm transition-all duration-200 hover:opacity-95 active:scale-[0.98] disabled:opacity-30"
            style={{ background: 'linear-gradient(135deg, var(--color-primary), #9333ea)' }}
          >
            {loading ? 'Connecting...' : 'Join Direct Arena'}
          </button>
        </form>
      </div>

      {/* ── Public Discovery Arena Feed ──────────────────────────────────── */}
      <div className="w-full bg-[var(--color-surface)] border border-[var(--color-border)] rounded-2xl p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 pb-6 border-b border-[var(--color-border)]">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <h2 className="text-xl font-bold text-white tracking-tight">Public Tournament Feed</h2>
            </div>
            <p className="text-xs text-[var(--color-muted)] mt-1">
              Browse scheduled live & upcoming assessments open to all platform participants.
            </p>
          </div>

          {/* Search & Filter Controls */}
          <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto">
            <div className="relative w-full sm:w-64">
              <IconSearch size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--color-muted)]" />
              <input
                type="text"
                placeholder="Search topics..."
                value={searchTopic}
                onChange={(e) => setSearchTopic(e.target.value)}
                className="w-full pl-9 pr-4 py-2 rounded-xl bg-black/20 border border-[var(--color-border)] text-white placeholder-[var(--color-muted)] text-xs focus:outline-none focus:border-[var(--color-primary)]"
              />
            </div>
            
            <div className="flex items-center gap-1 bg-black/20 p-1 rounded-xl border border-[var(--color-border)] w-full sm:w-auto overflow-x-auto">
              {[
                { id: 'all',   label: 'All Upcoming' },
                { id: 'soon',  label: 'Next 30 Minutes' },
                { id: 'today', label: 'Today' },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setTimeFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors ${
                    timeFilter === tab.id ? 'bg-[var(--color-primary)] text-white' : 'text-[var(--color-muted)] hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Room Grid */}
        {fetchingFeed ? (
          <div className="py-12 text-center text-xs text-[var(--color-muted)]">Loading tournament feed...</div>
        ) : publicRooms.length === 0 ? (
          <div className="py-12 text-center flex flex-col items-center justify-center border border-dashed rounded-xl bg-black/10 border-[var(--color-border)]">
            <IconSearch size={28} className="text-[var(--color-muted)] mb-2" />
            <p className="text-sm font-medium text-white">No scheduled assessments found</p>
            <p className="text-xs text-[var(--color-muted)] mt-1">Try adjusting your topic search or scheduling filter above.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {publicRooms.map((room) => {
              const startBadge = formatStartTime(room.scheduledStartTime);
              const isStartingSoon = startBadge.includes('Starts in') || startBadge === 'Launching...';
              
              return (
                <div
                  key={room.roomCode}
                  onClick={(e) => handleJoin(e, room.roomCode)}
                  className="p-5 rounded-2xl border bg-black/20 hover:bg-black/40 border-[var(--color-border)] hover:border-[var(--color-primary)] transition-all cursor-pointer flex flex-col justify-between gap-4 group"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-white/5 text-[var(--color-primary)] border border-white/5">
                        PIN: {room.roomCode}
                      </span>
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

                  <div className="flex items-center justify-between text-xs text-[var(--color-muted)] pt-3 border-t border-white/5">
                    <span className="truncate max-w-[140px]">Host: {room.hostId?.username || 'Instructor'}</span>
                    <span className="flex items-center gap-1 text-white font-medium">
                      <IconUsers size={14} className="text-[var(--color-primary)]" />
                      {room.players?.length || 0} Registered Combatants
                    </span>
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
