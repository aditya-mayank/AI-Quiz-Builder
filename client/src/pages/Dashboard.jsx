import { Link, useNavigate } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore';

const StatCard = ({ label, value, icon }) => (
  <div
    className="rounded-xl p-5 border flex items-center gap-4"
    style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
  >
    <div
      className="w-10 h-10 rounded-lg flex items-center justify-center text-xl flex-shrink-0"
      style={{ background: 'rgba(124,58,237,0.15)' }}
    >
      {icon}
    </div>
    <div>
      <p className="text-2xl font-bold text-white">{value}</p>
      <p className="text-xs text-[var(--color-muted)]">{label}</p>
    </div>
  </div>
);

const ActionCard = ({ to, icon, title, description, accent }) => (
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
      className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl"
      style={{ background: `${accent}22` }}
    >
      {icon}
    </div>
    <div>
      <h3 className="text-white font-semibold text-base">{title}</h3>
      <p className="text-[var(--color-muted)] text-sm mt-1">{description}</p>
    </div>
    <span className="text-xs font-medium mt-auto" style={{ color: accent }}>
      Get started →
    </span>
  </Link>
);

const Dashboard = () => {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">

      {/* Welcome Header */}
      <div className="flex items-center justify-between mb-10">
        <div>
          <h1 className="text-3xl font-bold text-white">
            Welcome back, <span style={{ color: 'var(--color-primary)' }}>{user?.name}</span> 👋
          </h1>
          <p className="text-[var(--color-muted)] mt-1 text-sm">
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

      {/* Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
        <StatCard icon="🧩" label="Quizzes Created" value="0" />
        <StatCard icon="🎮" label="Games Hosted" value="0" />
        <StatCard icon="🏆" label="Total Players" value="0" />
      </div>

      {/* Quick Actions */}
      <h2 className="text-lg font-semibold text-white mb-4">Quick Actions</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10">
        <ActionCard
          to="/host/create"
          icon="✨"
          title="Create a Quiz"
          description="Use AI to generate a quiz from any topic in seconds."
          accent="var(--color-primary)"
        />
        <ActionCard
          to="/play/join"
          icon="🎮"
          title="Join a Game"
          description="Enter a room code to join a live multiplayer quiz."
          accent="var(--color-accent)"
        />
      </div>

      {/* Recent Attempts */}
      <h2 className="text-lg font-semibold text-white mb-4">Recent Attempts</h2>
      <div
        className="rounded-xl border p-8 text-center"
        style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
      >
        <p className="text-4xl mb-3">📋</p>
        <p className="text-white font-medium">No attempts yet</p>
        <p className="text-[var(--color-muted)] text-sm mt-1">
          Create or join a quiz to see your results here.
        </p>
      </div>
    </div>
  );
};

export default Dashboard;
