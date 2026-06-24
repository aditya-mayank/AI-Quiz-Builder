import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getUserAnalytics } from '../services/analyticsService';

const difficultyColors = {
  easy:   { bar: '#22c55e', bg: 'rgba(34,197,94,0.15)'  },
  medium: { bar: '#eab308', bg: 'rgba(234,179,8,0.15)'  },
  hard:   { bar: '#ef4444', bg: 'rgba(239,68,68,0.15)'  },
};

const Analytics = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await getUserAnalytics();
        setData(res.data.data);
      } catch (err) {
        console.error('Failed to load analytics:', err);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-[var(--color-muted)] animate-pulse text-lg">Loading analytics...</div>
      </div>
    );
  }

  if (!data || data.overview.totalAttempts === 0) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-10">
        <h1 className="text-3xl font-bold text-white mb-2">Analytics</h1>
        <p className="text-[var(--color-muted)] text-sm mb-8">Your lifetime performance metrics.</p>
        <div className="rounded-xl border p-12 text-center" style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
          <div className="text-5xl mb-4 opacity-30">📊</div>
          <p className="text-white font-medium mb-1">No data yet</p>
          <p className="text-[var(--color-muted)] text-sm">Complete a quiz to see your analytics here.</p>
        </div>
      </div>
    );
  }

  const { overview, byDifficulty, recentAttempts } = data;

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      <h1 className="text-3xl font-bold text-white mb-2">Analytics</h1>
      <p className="text-[var(--color-muted)] text-sm mb-10">Your lifetime performance metrics.</p>

      {/* Overview Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-12">
        <StatBox label="Quizzes Taken" value={overview.totalAttempts} icon="🎮" />
        <StatBox label="Avg Score" value={overview.avgScore} icon="⭐" />
        <StatBox label="Overall Accuracy" value={`${overview.accuracy}%`} icon="🎯" />
        <StatBox label="Total Correct" value={`${overview.totalCorrect}/${overview.totalQuestions}`} icon="✅" />
      </div>

      {/* Accuracy by Difficulty */}
      <h2 className="text-lg font-semibold text-white mb-5">Accuracy by Difficulty</h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-12">
        {['easy', 'medium', 'hard'].map((diff) => {
          const d = byDifficulty.find((x) => x.difficulty === diff);
          const colors = difficultyColors[diff];
          const accuracy = d?.accuracy || 0;

          return (
            <div 
              key={diff}
              className="rounded-xl border p-6"
              style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
            >
              <div className="flex items-center justify-between mb-4">
                <span 
                  className="text-sm font-bold uppercase tracking-wider px-3 py-1 rounded-full"
                  style={{ background: colors.bg, color: colors.bar }}
                >
                  {diff}
                </span>
                <span className="text-2xl font-bold text-white">{accuracy}%</span>
              </div>

              {/* Bar */}
              <div className="h-3 rounded-full overflow-hidden mb-3" style={{ background: 'rgba(255,255,255,0.06)' }}>
                <div 
                  className="h-full rounded-full transition-all duration-1000 ease-out"
                  style={{ width: `${accuracy}%`, background: colors.bar }}
                />
              </div>

              <div className="flex justify-between text-xs text-[var(--color-muted)]">
                <span>{d?.attempts || 0} attempt{d?.attempts !== 1 ? 's' : ''}</span>
                <span>{d?.correctAnswers || 0}/{d?.totalQuestions || 0} correct</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Attempts */}
      <h2 className="text-lg font-semibold text-white mb-5">Recent Attempts</h2>
      {recentAttempts.length === 0 ? (
        <p className="text-[var(--color-muted)]">No recent attempts.</p>
      ) : (
        <div className="rounded-xl border overflow-hidden" style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
          <table className="w-full">
            <thead>
              <tr className="border-b" style={{ borderColor: 'var(--color-border)' }}>
                <th className="text-left text-xs text-[var(--color-muted)] uppercase tracking-wider p-4">Topic</th>
                <th className="text-left text-xs text-[var(--color-muted)] uppercase tracking-wider p-4 hidden sm:table-cell">Difficulty</th>
                <th className="text-center text-xs text-[var(--color-muted)] uppercase tracking-wider p-4">Score</th>
                <th className="text-center text-xs text-[var(--color-muted)] uppercase tracking-wider p-4">Accuracy</th>
                <th className="text-right text-xs text-[var(--color-muted)] uppercase tracking-wider p-4 hidden sm:table-cell">Date</th>
                <th className="p-4"></th>
              </tr>
            </thead>
            <tbody>
              {recentAttempts.map((a) => {
                const acc = a.totalQuestions > 0 ? Math.round((a.correctCount / a.totalQuestions) * 100) : 0;
                const dc = difficultyColors[a.quizDifficulty] || difficultyColors.medium;
                return (
                  <tr key={a._id} className="border-b last:border-0" style={{ borderColor: 'var(--color-border)' }}>
                    <td className="p-4 text-white font-medium text-sm">{a.quizTopic}</td>
                    <td className="p-4 hidden sm:table-cell">
                      <span className="text-xs font-medium px-2 py-0.5 rounded-full" style={{ background: dc.bg, color: dc.bar }}>
                        {a.quizDifficulty}
                      </span>
                    </td>
                    <td className="p-4 text-center text-[var(--color-primary)] font-bold">{a.score}</td>
                    <td className="p-4 text-center">
                      <span className={`font-bold ${acc >= 70 ? 'text-green-400' : acc >= 40 ? 'text-yellow-400' : 'text-red-400'}`}>
                        {acc}%
                      </span>
                    </td>
                    <td className="p-4 text-right text-xs text-[var(--color-muted)] hidden sm:table-cell">
                      {new Date(a.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </td>
                    <td className="p-4 text-right">
                      <Link to={`/results/${a._id}`} className="text-xs text-[var(--color-primary)] hover:underline">
                        Review →
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

// ── StatBox component ─────────────────────────────────────────────────
const StatBox = ({ label, value, icon }) => (
  <div className="rounded-xl p-5 border" style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
    <div className="flex items-center gap-3 mb-3">
      <div className="w-9 h-9 rounded-lg flex items-center justify-center text-lg" style={{ background: 'rgba(124,58,237,0.15)' }}>
        {icon}
      </div>
    </div>
    <p className="text-2xl font-bold text-white">{value}</p>
    <p className="text-xs text-[var(--color-muted)] mt-1">{label}</p>
  </div>
);

export default Analytics;
