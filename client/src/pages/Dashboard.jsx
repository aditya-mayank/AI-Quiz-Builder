import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore';
import { getUserAnalytics } from '../services/analyticsService';
import { getPublicRooms } from '../services/roomService';
import { IconGamepad, IconStar, IconTarget, IconCheck, IconSparkles, IconFileText } from '../components/Icons';

const StatCard = ({ label, value, Icon, accent }) => (
  <div
    className="rounded-xl p-5 border flex items-center gap-4"
    style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
  >
    <div
      className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0"
      style={{ background: accent || 'rgba(124,58,237,0.15)', color: accent ? accent.replace('0.15)', '1)') : '#7c3aed' }}
    >
      <Icon size={20} />
    </div>
    <div>
      <p className="text-2xl font-bold text-white">{value}</p>
      <p className="text-xs text-[var(--color-muted)]">{label}</p>
    </div>
  </div>
);

const ActionCard = ({ to, Icon, title, description, accent }) => (
  <Link
    to={to}
    className="group rounded-xl p-6 border flex flex-col gap-3 transition-all duration-200 hover:border-opacity-60"
    style={{
      background: 'var(--color-surface)',
      borderColor: 'var(--color-border)',
    }}
    onMouseEnter={(e) => (e.currentTarget.style.borderColor = accent)}
    onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--color-border)')}
  >
    <div
      className="w-12 h-12 rounded-xl flex items-center justify-center transition-transform group-hover:scale-105"
      style={{ background: `${accent}18`, color: accent }}
    >
      <Icon size={24} />
    </div>
    <div>
      <h3 className="text-white font-semibold text-base tracking-tight">{title}</h3>
      <p className="text-[var(--color-muted)] text-sm mt-1 leading-relaxed">{description}</p>
    </div>
    <span className="text-xs font-medium mt-auto flex items-center gap-1" style={{ color: accent }}>
      Get started →
    </span>
  </Link>
);

const Dashboard = () => {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();
  const [stats, setStats] = useState(null);
  const [recentAttempts, setRecentAttempts] = useState([]);
  const [myActiveRooms, setMyActiveRooms] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await getUserAnalytics();
        setStats(res.data.data.overview);
        setRecentAttempts(res.data.data.recentAttempts || []);
      } catch (err) {
        console.error('Failed to load analytics:', err);
      }
      try {
        const roomsRes = await getPublicRooms();
        const activeHosted = (roomsRes.data.data || []).filter(r => 
          r.hostId && ((r.hostId._id || r.hostId).toString() === (user?._id || user?.id)?.toString() || r.hostId.username === user?.username)
        );
        setMyActiveRooms(activeHosted);
      } catch (e) {}
    };
    fetchData();
  }, [user]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">

      {/* Welcome Header */}
      <div className="flex items-center justify-between mb-10">
        <div>
          <h1 className="text-3xl font-bold text-white tracking-tight">
            Overview, <span style={{ color: 'var(--color-primary)' }}>{user?.name}</span>
          </h1>
          <p className="text-[var(--color-muted)] mt-1 text-sm font-normal">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
        </div>
        <button
          id="dashboard-logout"
          onClick={handleLogout}
          className="text-sm font-medium text-[var(--color-muted)] hover:text-white px-4 py-2 rounded-lg transition-colors border"
          style={{ borderColor: 'var(--color-border)' }}
        >
          Log out
        </button>
      </div>

      {/* Stats Row — Live Data */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-10">
        <StatCard Icon={IconGamepad} label="Quizzes Taken" value={stats?.totalAttempts || 0} accent="rgba(124,58,237,0.15)" />
        <StatCard Icon={IconStar} label="Avg Score" value={stats?.avgScore || 0} accent="rgba(234,179,8,0.15)" />
        <StatCard Icon={IconTarget} label="Accuracy" value={`${stats?.accuracy || 0}%`} accent="rgba(34,197,94,0.15)" />
        <StatCard Icon={IconCheck} label="Total Correct" value={stats?.totalCorrect || 0} accent="rgba(59,130,246,0.15)" />
      </div>

      {myActiveRooms.length > 0 && (
        <div className="mb-10">
          <h2 className="text-lg font-semibold text-purple-300 tracking-tight mb-3 flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-purple-400 animate-pulse" />
            Active Hosted Arenas ({myActiveRooms.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {myActiveRooms.map(r => (
              <div key={r.roomCode} className="p-5 rounded-xl border bg-purple-900/10 border-purple-500/30 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">
                    PIN: {r.roomCode}
                  </span>
                  <h3 className="text-white font-bold text-sm mt-2 truncate">{r.topic || 'Assessment Session'}</h3>
                  <p className="text-xs text-[var(--color-muted)] mt-0.5">{r.players?.length || 0} combatants registered</p>
                </div>
                <Link
                  to={`/host/lobby/${r.roomCode}`}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-purple-600 hover:bg-purple-500 transition-all shadow shrink-0 text-center"
                >
                  Manage Lobby →
                </Link>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <h2 className="text-lg font-semibold text-white tracking-tight mb-4">Quick Actions</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10">
        <ActionCard
          to="/host/create"
          Icon={IconSparkles}
          title="Create Assessment"
          description="Synthesize structured question sets on any topic using AI."
          accent="#7c3aed"
        />
        <ActionCard
          to="/join"
          Icon={IconGamepad}
          title="Join Session"
          description="Connect to an active synchronized multiplayer room."
          accent="#06b6d4"
        />
      </div>

      {/* Recent Attempts */}
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-white tracking-tight">Recent Sessions</h2>
        {recentAttempts.length > 0 && (
          <Link to="/history" className="text-sm text-[var(--color-primary)] hover:underline">
            View All →
          </Link>
        )}
      </div>
      
      {recentAttempts.length === 0 ? (
        <div
          className="rounded-xl border p-10 text-center flex flex-col items-center justify-center"
          style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
        >
          <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 text-[var(--color-muted)] bg-white/5">
            <IconFileText size={24} />
          </div>
          <p className="text-white font-medium">No activity recorded</p>
          <p className="text-[var(--color-muted)] text-sm mt-1 max-w-xs mx-auto">
            Create or join an assessment room to populate your session history.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {recentAttempts.slice(0, 5).map((a) => {
            const acc = a.totalQuestions > 0 ? Math.round((a.correctCount / a.totalQuestions) * 100) : 0;
            return (
              <Link
                key={a._id}
                to={`/results/${a._id}`}
                className="flex items-center justify-between p-4 rounded-xl border transition-all hover:border-[var(--color-primary)]"
                style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
              >
                <div className="flex items-center gap-4 min-w-0">
                  <div 
                    className={`w-10 h-10 rounded-lg flex items-center justify-center text-xs font-mono font-bold shrink-0 ${acc >= 70 ? 'text-emerald-400 bg-emerald-400/10 border border-emerald-500/20' : acc >= 40 ? 'text-amber-400 bg-amber-400/10 border border-amber-500/20' : 'text-rose-400 bg-rose-400/10 border border-rose-500/20'}`}
                  >
                    {acc}%
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-white font-medium text-sm truncate">{a.quizTopic}</h3>
                    <p className="text-xs text-[var(--color-muted)] mt-0.5">
                      {a.correctCount}/{a.totalQuestions} correct · {new Date(a.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </p>
                  </div>
                </div>
                <span className="text-[var(--color-primary)] font-mono font-bold text-sm shrink-0 ml-4">{a.score} pts</span>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default Dashboard;
