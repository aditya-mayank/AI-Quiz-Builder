import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getUserHistory } from '../services/analyticsService';

const difficultyColors = {
  easy:   { bg: 'rgba(34,197,94,0.12)',  text: '#22c55e' },
  medium: { bg: 'rgba(234,179,8,0.12)',  text: '#eab308' },
  hard:   { bg: 'rgba(239,68,68,0.12)',  text: '#ef4444' },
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
        <div className="text-[var(--color-muted)] animate-pulse text-lg">Loading history...</div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-6 py-10">
      <h1 className="text-3xl font-bold text-white mb-2">Quiz History</h1>
      <p className="text-[var(--color-muted)] text-sm mb-8">Your past quiz attempts and results.</p>

      {attempts.length === 0 ? (
        <div className="rounded-xl border p-12 text-center" style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
          <div className="text-5xl mb-4 opacity-30">📋</div>
          <p className="text-white font-medium mb-1">No quiz history yet</p>
          <p className="text-[var(--color-muted)] text-sm">Join a quiz game to see your results here.</p>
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
                className="block rounded-xl border p-5 transition-all duration-200 hover:border-[var(--color-primary)]"
                style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4 min-w-0">
                    <div 
                      className={`w-12 h-12 rounded-xl flex items-center justify-center text-lg font-bold shrink-0 ${accuracy >= 70 ? 'text-green-400' : accuracy >= 40 ? 'text-yellow-400' : 'text-red-400'}`}
                      style={{ background: accuracy >= 70 ? 'rgba(34,197,94,0.12)' : accuracy >= 40 ? 'rgba(234,179,8,0.12)' : 'rgba(239,68,68,0.12)' }}
                    >
                      {accuracy}%
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-white font-semibold truncate">{a.topic}</h3>
                      <div className="flex items-center gap-3 mt-1">
                        <span 
                          className="text-xs font-medium px-2 py-0.5 rounded-full"
                          style={{ background: dc.bg, color: dc.text }}
                        >
                          {a.difficulty}
                        </span>
                        <span className="text-xs text-[var(--color-muted)]">
                          {a.correctCount}/{a.totalQuestions} correct
                        </span>
                        <span className="text-xs text-[var(--color-muted)]">
                          {new Date(a.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="text-right shrink-0 ml-4">
                    <p className="text-[var(--color-primary)] font-bold text-lg">{a.score}</p>
                    <p className="text-xs text-[var(--color-muted)]">pts</p>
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
