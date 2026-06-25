import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getUserAnalytics } from '../services/analyticsService';
import { IconChart, IconGamepad, IconStar, IconTarget, IconCheck } from '../components/Icons';

const difficultyColors = {
  easy:   { bar: '#34d399', bg: 'rgba(52,211,153,0.12)' },
  medium: { bar: '#fbbf24', bg: 'rgba(251,191,36,0.12)' },
  hard:   { bar: '#f87171', bg: 'rgba(248,113,113,0.12)' },
};

const StatBox = ({ label, value, Icon }) => (
  <div className="rounded-2xl p-5 border" style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
    <div className="flex items-center gap-3 mb-3">
      <div className="w-10 h-10 rounded-xl flex items-center justify-center text-[var(--color-primary)] bg-[var(--color-primary)]/10 border border-[var(--color-primary)]/20">
        <Icon size={20} />
      </div>
    </div>
    <p className="text-2xl sm:text-3xl font-mono font-extrabold text-white tracking-tight">{value}</p>
    <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--color-muted)] mt-1">{label}</p>
  </div>
);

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
        <div className="text-[var(--color-muted)] animate-pulse font-mono text-sm">Aggregating performance metrics...</div>
      </div>
    );
  }

  if (!data || data.overview.totalAttempts === 0) {
    return (
      <div className="max-w-4xl mx-auto px-6 py-10">
        <h1 className="text-3xl font-bold text-white tracking-tight mb-1">Performance Analytics</h1>
        <p className="text-[var(--color-muted)] text-sm mb-8">Lifetime precision and accuracy distribution.</p>
        <div className="rounded-2xl border p-12 text-center flex flex-col items-center justify-center" style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
          <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 bg-white/5 text-[var(--color-muted)]">
            <IconChart size={24} />
          </div>
          <p className="text-white font-semibold mb-1">Insufficient Data</p>
          <p className="text-[var(--color-muted)] text-xs">Complete an assessment run to compute performance pipelines.</p>
        </div>
      </div>
    );
  }

  const { overview, byDifficulty, recentAttempts } = data;

  return (
    <div className="max-w-5xl mx-auto px-6 py-10">
      <h1 className="text-3xl font-bold text-white tracking-tight mb-1">Performance Analytics</h1>
      <p className="text-[var(--color-muted)] text-sm mb-10">Lifetime precision and accuracy distribution.</p>

      {/* Overview Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-12">
        <StatBox label="Assessments" value={overview.totalAttempts} Icon={IconGamepad} />
        <StatBox label="Mean Score" value={overview.avgScore} Icon={IconStar} />
        <StatBox label="Precision Rate" value={`${overview.accuracy}%`} Icon={IconTarget} />
        <StatBox label="Items Correct" value={`${overview.totalCorrect}/${overview.totalQuestions}`} Icon={IconCheck} />
      </div>

      {/* Accuracy by Difficulty */}
      <h2 className="text-lg font-semibold text-white tracking-tight mb-5">Accuracy by Difficulty Tier</h2>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-12">
        {['easy', 'medium', 'hard'].map((diff) => {
          const d = byDifficulty.find((x) => x.difficulty === diff);
          const colors = difficultyColors[diff];
          const accuracy = d?.accuracy || 0;

          return (
            <div 
              key={diff}
              className="rounded-2xl border p-6 bg-[var(--color-surface)] border-[var(--color-border)]"
            >
              <div className="flex items-center justify-between mb-4">
                <span 
                  className="text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-1 rounded"
                  style={{ background: colors.bg, color: colors.bar }}
                >
                  {diff} Tier
                </span>
                <span className="text-2xl font-mono font-bold text-white">{accuracy}%</span>
              </div>

              {/* Bar */}
              <div className="h-2 rounded-full overflow-hidden mb-4 bg-white/5">
                <div 
                  className="h-full rounded-full transition-all duration-1000 ease-out"
                  style={{ width: `${accuracy}%`, background: colors.bar }}
                />
              </div>

              <div className="flex justify-between text-xs font-mono text-[var(--color-muted)]">
                <span>{d?.attempts || 0} run{d?.attempts !== 1 ? 's' : ''}</span>
                <span>{d?.correctAnswers || 0}/{d?.totalQuestions || 0} correct</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Recent Attempts */}
      <h2 className="text-lg font-semibold text-white tracking-tight mb-5">Recent Runs</h2>
      {recentAttempts.length === 0 ? (
        <p className="text-[var(--color-muted)] text-sm">No recent activity.</p>
      ) : (
        <div className="rounded-2xl border overflow-hidden bg-[var(--color-surface)] border-[var(--color-border)]">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[var(--color-border)] bg-black/10">
                <th className="text-left text-[10px] font-mono text-[var(--color-muted)] uppercase tracking-wider p-4">Subject</th>
                <th className="text-left text-[10px] font-mono text-[var(--color-muted)] uppercase tracking-wider p-4 hidden sm:table-cell">Tier</th>
                <th className="text-center text-[10px] font-mono text-[var(--color-muted)] uppercase tracking-wider p-4">Score</th>
                <th className="text-center text-[10px] font-mono text-[var(--color-muted)] uppercase tracking-wider p-4">Precision</th>
                <th className="text-right text-[10px] font-mono text-[var(--color-muted)] uppercase tracking-wider p-4 hidden sm:table-cell">Timestamp</th>
                <th className="p-4"></th>
              </tr>
            </thead>
            <tbody>
              {recentAttempts.map((a) => {
                const acc = a.totalQuestions > 0 ? Math.round((a.correctCount / a.totalQuestions) * 100) : 0;
                const dc = difficultyColors[a.quizDifficulty] || difficultyColors.medium;
                return (
                  <tr key={a._id} className="border-b last:border-0 border-[var(--color-border)] transition-colors hover:bg-white/[0.02]">
                    <td className="p-4 text-white font-medium text-sm">{a.quizTopic}</td>
                    <td className="p-4 hidden sm:table-cell">
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded" style={{ background: dc.bg, color: dc.bar }}>
                        {a.quizDifficulty}
                      </span>
                    </td>
                    <td className="p-4 text-center text-[var(--color-primary)] font-mono font-bold">{a.score}</td>
                    <td className="p-4 text-center">
                      <span className={`font-mono font-bold text-xs ${acc >= 70 ? 'text-emerald-400' : acc >= 40 ? 'text-amber-400' : 'text-rose-400'}`}>
                        {acc}%
                      </span>
                    </td>
                    <td className="p-4 text-right text-xs font-mono text-[var(--color-muted)] hidden sm:table-cell">
                      {new Date(a.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </td>
                    <td className="p-4 text-right">
                      <Link to={`/results/${a._id}`} className="text-xs font-semibold text-[var(--color-primary)] hover:underline">
                        Audit →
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

export default Analytics;
