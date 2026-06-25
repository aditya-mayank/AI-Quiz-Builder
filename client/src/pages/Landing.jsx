import { Link } from 'react-router-dom';
import useAuthStore from '../store/useAuthStore';

const FEATURES = [
  {
    icon: '✨',
    title: 'AI-Generated Questions',
    desc: 'Enter any topic and our AI crafts perfectly balanced multiple-choice questions in seconds.',
    color: '#7c3aed',
  },
  {
    icon: '⚡',
    title: 'Real-Time Multiplayer',
    desc: 'Host a live room with a 6-digit code. Up to 50 players compete simultaneously via WebSockets.',
    color: '#06b6d4',
  },
  {
    icon: '🏆',
    title: 'Live Leaderboards',
    desc: 'Speed-based scoring rewards fast thinkers. Scores update live as every answer comes in.',
    color: '#f59e0b',
  },
  {
    icon: '📊',
    title: 'Performance Analytics',
    desc: 'Track accuracy across difficulty levels. Review every question you got wrong with AI explanations.',
    color: '#22c55e',
  },
];

const STEPS = [
  { num: '01', title: 'Enter a Topic',    desc: 'Type any subject — history, coding, science, sports. The AI does the rest.' },
  { num: '02', title: 'Host a Room',      desc: 'Get a 6-digit code instantly. Share it with your friends or students.' },
  { num: '03', title: 'Play & Compete',   desc: 'Answer questions against the clock. Speed bonuses reward the quickest minds.' },
  { num: '04', title: 'Review & Improve', desc: 'See exactly what you got wrong and why. AI explanations for every answer.' },
];

const Landing = () => {
  const { isAuthenticated } = useAuthStore();

  return (
    <div className="overflow-x-hidden">

      {/* ── Hero ────────────────────────────────────────────────────── */}
      <section className="relative flex flex-col items-center justify-center min-h-screen px-6 text-center">
        {/* Ambient glow */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[600px] h-[600px] rounded-full opacity-20"
            style={{ background: 'radial-gradient(circle, var(--color-primary) 0%, transparent 70%)' }} />
          <div className="absolute top-1/3 left-1/4 w-64 h-64 rounded-full opacity-10"
            style={{ background: 'radial-gradient(circle, var(--color-accent) 0%, transparent 70%)' }} />
        </div>

        <div className="relative z-10 max-w-4xl">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full border text-sm font-medium mb-8"
            style={{ background: 'rgba(124,58,237,0.1)', borderColor: 'rgba(124,58,237,0.3)', color: 'var(--color-primary)' }}>
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            Powered by Gemini AI
          </div>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-bold text-white leading-tight mb-6">
            Build & Host{' '}
            <span className="relative inline-block">
              <span style={{ background: 'linear-gradient(135deg, var(--color-primary), var(--color-accent))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                AI-Powered
              </span>
            </span>
            {' '}Quizzes
          </h1>

          <p className="text-lg sm:text-xl text-[var(--color-muted)] max-w-2xl mx-auto mb-10 leading-relaxed">
            Generate quiz questions on any topic in seconds, then host a live multiplayer game with real-time scoring and leaderboards — all powered by AI.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            {isAuthenticated ? (
              <Link
                to="/host/create"
                className="px-8 py-4 rounded-xl text-white font-bold text-base transition-all duration-200 hover:scale-105 hover:shadow-2xl"
                style={{ background: 'linear-gradient(135deg, var(--color-primary), #9333ea)', boxShadow: '0 0 30px rgba(124,58,237,0.35)' }}
              >
                ✨ Create a Quiz
              </Link>
            ) : (
              <>
                <Link
                  to="/signup"
                  className="px-8 py-4 rounded-xl text-white font-bold text-base transition-all duration-200 hover:scale-105 hover:shadow-2xl"
                  style={{ background: 'linear-gradient(135deg, var(--color-primary), #9333ea)', boxShadow: '0 0 30px rgba(124,58,237,0.35)' }}
                >
                  Get Started Free →
                </Link>
                <Link
                  to="/login"
                  className="px-8 py-4 rounded-xl text-white font-semibold text-base border transition-all duration-200 hover:bg-white/5"
                  style={{ borderColor: 'var(--color-border)' }}
                >
                  Sign In
                </Link>
              </>
            )}
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-10 flex flex-col items-center gap-2 opacity-40">
          <span className="text-xs text-[var(--color-muted)]">Scroll to explore</span>
          <div className="w-0.5 h-8 rounded-full" style={{ background: 'linear-gradient(to bottom, var(--color-primary), transparent)' }} />
        </div>
      </section>

      {/* ── Features ────────────────────────────────────────────────── */}
      <section className="px-6 py-24 max-w-6xl mx-auto">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">Everything you need to run great quizzes</h2>
          <p className="text-[var(--color-muted)] max-w-xl mx-auto">
            From generation to gameplay to analytics — every part of the quiz experience is designed for speed and fun.
          </p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {FEATURES.map((f) => (
            <div
              key={f.title}
              className="rounded-2xl p-6 border transition-all duration-300 hover:scale-[1.02]"
              style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
              onMouseEnter={e => e.currentTarget.style.borderColor = f.color + '60'}
              onMouseLeave={e => e.currentTarget.style.borderColor = 'var(--color-border)'}
            >
              <div className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl mb-4"
                style={{ background: f.color + '18' }}>
                {f.icon}
              </div>
              <h3 className="text-white font-semibold text-base mb-2">{f.title}</h3>
              <p className="text-[var(--color-muted)] text-sm leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── How It Works ────────────────────────────────────────────── */}
      <section className="px-6 py-24" style={{ background: 'rgba(124,58,237,0.04)', borderTop: '1px solid var(--color-border)', borderBottom: '1px solid var(--color-border)' }}>
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">How it works</h2>
            <p className="text-[var(--color-muted)]">From zero to live quiz in under 2 minutes.</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
            {STEPS.map((s, i) => (
              <div key={s.num} className="flex flex-col gap-3">
                <span className="text-4xl font-bold opacity-20" style={{ color: 'var(--color-primary)' }}>{s.num}</span>
                <h3 className="text-white font-semibold text-lg">{s.title}</h3>
                <p className="text-[var(--color-muted)] text-sm leading-relaxed">{s.desc}</p>
                {i < STEPS.length - 1 && (
                  <div className="hidden lg:block absolute" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── CTA ─────────────────────────────────────────────────────── */}
      <section className="px-6 py-24 max-w-4xl mx-auto text-center">
        <div className="rounded-3xl p-10 sm:p-16 border relative overflow-hidden"
          style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
          <div className="absolute inset-0 opacity-10"
            style={{ background: 'radial-gradient(ellipse at center, var(--color-primary) 0%, transparent 70%)' }} />
          <div className="relative">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">Ready to host your first quiz?</h2>
            <p className="text-[var(--color-muted)] mb-8 max-w-lg mx-auto">
              Create an account in seconds and start your first AI-powered quiz game for free.
            </p>
            <Link
              to={isAuthenticated ? '/host/create' : '/signup'}
              className="inline-block px-10 py-4 rounded-xl text-white font-bold text-base transition-all duration-200 hover:scale-105 hover:shadow-2xl"
              style={{ background: 'linear-gradient(135deg, var(--color-primary), #9333ea)', boxShadow: '0 0 40px rgba(124,58,237,0.4)' }}
            >
              {isAuthenticated ? '✨ Create a Quiz' : 'Get Started for Free'}
            </Link>
          </div>
        </div>
      </section>

    </div>
  );
};

export default Landing;
