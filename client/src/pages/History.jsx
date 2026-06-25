import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getUserHistory } from '../services/analyticsService';
import { IconFileText } from '../components/Icons';

const difficultyColors = {
  easy:   { bg: 'rgba(34,197,94,0.1)',  text: '#34d399' },
  medium: { bg: 'rgba(234,179,8,0.1)',  text: '#fbbf24' },
  hard:   { bg: 'rgba(239,68,68,0.1)',  text: '#f87171' },
};

const History = () => {
  const [attempts, setAttempts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await getUserHistory();
        setAttempts(res.data.data);
      } catch (err) {
        console.error('Failed to load history:', err);
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-[var(--color-muted)] animate-pulse font-mono text-sm">Querying session history...</div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-10">
      <h1 className="text-3xl font-bold text-white tracking-tight mb-1">Session History</h1>
      <p className="text-[var(--color-muted)] text-sm mb-8">Comprehensive audit log of your completed assessment runs.</p>

      {attempts.length === 0 ? (
        <div className="rounded-2xl border p-12 text-center flex flex-col items-center justify-center" style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
          <div className="w-12 h-12 rounded-xl flex items-center justify-center mb-4 bg-white/5 text-[var(--color-muted)]">
            <IconFileText size={24} />
          </div>
          <p className="text-white font-semibold mb-1">Archive Empty</p>
          <p className="text-[var(--color-muted)] text-xs max-w-xs mx-auto">Execute or connect to a live assessment session to populate audit records.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {attempts.map((a) => {
            const accuracy = a.totalQuestions > 0 ? Math.round((a.correctCount / a.totalQuestions) * 100) : 0;
            const dc = difficultyColors[a.difficulty] || difficultyColors.medium;

            return (
              <Link
                key={a._id}
                to={`/results/${a._id}`}
                className="block rounded-2xl border p-5 transition-all duration-200 hover:border-[var(--color-primary)] bg-[var(--color-surface)] border-[var(--color-border)]"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 min-w-0">
                    <div 
                      className={`w-12 h-12 rounded-xl flex items-center justify-center text-sm font-mono font-bold shrink-0 ${accuracy >= 70 ? 'text-emerald-400 bg-emerald-400/10 border border-emerald-500/20' : accuracy >= 40 ? 'text-amber-400 bg-amber-400/10 border border-amber-500/20' : 'text-rose-400 bg-rose-400/10 border border-rose-500/20'}`}
                    >
                      {accuracy}%
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-white font-semibold text-sm sm:text-base truncate tracking-tight">{a.topic}</h3>
                      <div className="flex items-center gap-3 mt-1">
                        <span 
                          className="text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded"
                          style={{ background: dc.bg, color: dc.text }}
                        >
                          {a.difficulty} Tier
                        </span>
                        <span className="text-xs text-[var(--color-muted)] font-mono">
                          {a.correctCount}/{a.totalQuestions} correct
                        </span>
                        <span className="text-xs text-[var(--color-muted)]">
                          {new Date(a.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0 ml-4">
                    <p className="text-[var(--color-primary)] font-mono font-bold text-base sm:text-lg">{a.score}</p>
                    <p className="text-[10px] uppercase tracking-wider text-[var(--color-muted)] font-semibold">pts</p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default History;
