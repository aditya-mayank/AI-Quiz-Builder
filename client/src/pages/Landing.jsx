import { Link } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore';
import { IconSparkles, IconZap, IconTrophy, IconChart } from '../components/Icons';

const FEATURES = [
  {
    Icon: IconSparkles,
    title: 'Dynamic Question Generation',
    desc: 'Enter any subject matter and our engine crafts properly weighted multiple-choice assessments with high precision.',
    color: '#7c3aed',
  },
  {
    Icon: IconZap,
    title: 'Low-Latency Sync Engine',
    desc: 'Host interactive rooms via custom room codes. Connect up to 50 concurrent participants synchronized over WebSockets.',
    color: '#06b6d4',
  },
  {
    Icon: IconTrophy,
    title: 'Real-Time Leaderboards',
    desc: 'Server-authoritative scoring rewards swift accuracy. Participant rankings recalculate live with sub-second latency.',
    color: '#f59e0b',
  },
  {
    Icon: IconChart,
    title: 'Granular Performance Metrics',
    desc: 'Evaluate accuracy distributions across difficulty tiers. Review missed items with structured answer breakdowns.',
    color: '#22c55e',
  },
];

const STEPS = [
  { num: '01', title: 'Define Subject',   desc: 'Specify any technical domain or topic area. The automated pipeline structures the assessment.' },
  { num: '02', title: 'Initialize Room',  desc: 'Generate a unique room code immediately. Distribute access credentials to participants.' },
  { num: '03', title: 'Execute Live',     desc: 'Participants complete items against server-side timers. Speed multipliers incentivize quick reasoning.' },
  { num: '04', title: 'Analyze Results',  desc: 'Inspect granular error reports and review automated rationale for optimal comprehension.' },
];

const Landing = () => {
  const { isAuthenticated } = useAuthStore();

  return (
    <div className="overflow-x-hidden">

      {/* ── Hero ────────────────────────────────────────────────────── */}
      <section className="relative flex flex-col items-center justify-center min-h-screen px-6 text-center">
        {/* Ambient glow */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full opacity-15"
            style={{ background: 'radial-gradient(circle, var(--color-primary) 0%, transparent 70%)' }} />
          <div className="absolute top-1/3 left-1/4 w-64 h-64 rounded-full opacity-10"
            style={{ background: 'radial-gradient(circle, var(--color-accent) 0%, transparent 70%)' }} />
        </div>

        <div className="relative z-10 max-w-4xl">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border text-xs font-semibold tracking-wider uppercase mb-8"
            style={{ background: 'rgba(124,58,237,0.08)', borderColor: 'rgba(124,58,237,0.25)', color: 'var(--color-primary)' }}>
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
            High-Performance Assessment Platform
          </div>

          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold text-white leading-tight tracking-tight mb-6">
            Real-Time{' '}
            <span className="relative inline-block">
              <span style={{ background: 'linear-gradient(135deg, var(--color-primary), var(--color-accent))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                Multiplayer
              </span>
            </span>
            {' '}Quiz Engine
          </h1>

          <p className="text-base sm:text-xl text-[var(--color-muted)] max-w-2xl mx-auto mb-10 leading-relaxed font-normal">
            Synthesize balanced question sets in seconds, then orchestrate synchronized live competition with server-authoritative timers and live ranking calculations.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            {isAuthenticated ? (
              <Link
                to="/host/create"
                className="flex items-center justify-center gap-2 px-8 py-4 rounded-xl text-white font-semibold text-sm transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
                style={{ background: 'linear-gradient(135deg, var(--color-primary), #9333ea)', boxShadow: '0 0 30px rgba(124,58,237,0.25)' }}
              >
                <IconSparkles size={18} />
                Create Quiz
              </Link>
            ) : (
              <>
                <Link
                  to="/signup"
                  className="px-8 py-4 rounded-xl text-white font-semibold text-sm transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
                  style={{ background: 'linear-gradient(135deg, var(--color-primary), #9333ea)', boxShadow: '0 0 30px rgba(124,58,237,0.25)' }}
                >
                  Get Started Free
                </Link>
                <Link
                  to="/login"
                  className="px-8 py-4 rounded-xl text-white font-medium text-sm border transition-all duration-200 hover:bg-white/5"
                  style={{ borderColor: 'var(--color-border)' }}
                >
                  Sign In
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-10 flex flex-col items-center gap-2 opacity-30">
          <span className="text-[10px] uppercase tracking-widest text-[var(--color-muted)] font-semibold">Explore System</span>
          <div className="w-0.5 h-6 rounded-full" style={{ background: 'linear-gradient(to bottom, var(--color-primary), transparent)' }} />
        </div>
      </section>

      {/* ── Features ────────────────────────────────────────────────── */}
      <section className="px-6 py-24 max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-2xl sm:text-4xl font-bold text-white tracking-tight mb-4">Architected for Synchronized Gameplay</h2>
          <p className="text-[var(--color-muted)] text-sm sm:text-base max-w-xl mx-auto">
            From generation to state management to analytics — designed for low latency, reliability, and scale.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {FEATURES.map(({ Icon, title, desc, color }) => (
            <div
              key={title}
              className="rounded-2xl p-6 border transition-all duration-300 hover:scale-[1.01]"
              style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
              onMouseEnter={e => e.currentTarget.style.borderColor = color + '50'}
              onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--color-border)'}
            >
              <div className="w-10 h-10 rounded-xl flex items-center justify-center mb-5"
                style={{ background: color + '15', color }}>
                <Icon size={20} />
              </div>
              <h3 className="text-white font-semibold text-base tracking-tight mb-2">{title}</h3>
              <p className="text-[var(--color-muted)] text-xs sm:text-sm leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── How It Works ────────────────────────────────────────────── */}
      <section className="px-6 py-24" style={{ background: 'rgba(124,58,237,0.02)', borderTop: '1px solid var(--color-border)', borderBottom: '1px solid var(--color-border)' }}>
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-2xl sm:text-4xl font-bold text-white tracking-tight mb-4">System Workflow</h2>
            <p className="text-[var(--color-muted)] text-sm sm:text-base">Streamlined deployment from initial topic to live session.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {STEPS.map((s) => (
              <div key={s.num} className="flex flex-col gap-3">
                <span className="text-3xl font-mono font-bold opacity-30" style={{ color: 'var(--color-primary)' }}>{s.num}</span>
                <h3 className="text-white font-semibold text-base tracking-tight">{s.title}</h3>
                <p className="text-[var(--color-muted)] text-xs sm:text-sm leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ─────────────────────────────────────────────────────── */}
      <section className="px-6 py-24 max-w-4xl mx-auto text-center">
        <div className="rounded-3xl p-10 sm:p-16 border relative overflow-hidden"
          style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
          <div className="absolute inset-0 opacity-10 pointer-events-none"
            style={{ background: 'radial-gradient(ellipse at center, var(--color-primary) 0%, transparent 70%)' }} />
          <div className="relative z-10">
            <h2 className="text-2xl sm:text-4xl font-bold text-white tracking-tight mb-4">Initialize Your First Session</h2>
            <p className="text-[var(--color-muted)] text-sm sm:text-base mb-8 max-w-lg mx-auto">
              Deploy interactive assessments backed by automated generation and real-time state synchronization.
            </p>
            <Link
              to={isAuthenticated ? '/host/create' : '/signup'}
              className="inline-flex items-center justify-center gap-2 px-8 py-4 rounded-xl text-white font-semibold text-sm transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
              style={{ background: 'linear-gradient(135deg, var(--color-primary), #9333ea)', boxShadow: '0 0 30px rgba(124,58,237,0.3)' }}
            >
              {isAuthenticated ? (
                <>
                  <IconSparkles size={18} />
                  Create Quiz
                </>
              ) : (
                'Get Started Free'
              )}
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
};

export default Landing;
