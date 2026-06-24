import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getAttemptReview } from '../services/analyticsService';

const OPTION_LABELS = ['A', 'B', 'C', 'D'];

const Results = () => {
  const { attemptId } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await getAttemptReview(attemptId);
        setData(res.data.data);
      } catch (err) {
        setError(err.response?.data?.error || 'Failed to load results.');
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [attemptId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-[var(--color-muted)] animate-pulse text-lg">Loading results...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <p className="text-red-400 text-lg mb-4">{error}</p>
          <Link to="/dashboard" className="text-[var(--color-primary)] hover:underline">Back to Dashboard</Link>
        </div>
      </div>
    );
  }

  const { topic, difficulty, score, totalQuestions, correctCount, questions, createdAt } = data;
  const accuracy = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  return (
    <div className="max-w-4xl mx-auto px-6 py-10">
      {/* Header */}
      <div className="mb-10">
        <Link to="/dashboard" className="text-sm text-[var(--color-muted)] hover:text-white transition-colors mb-4 inline-block">
          ← Back to Dashboard
        </Link>
        <h1 className="text-3xl font-bold text-white mb-2">Quiz Review</h1>
        <p className="text-[var(--color-muted)] text-sm">
          {topic} · {difficulty} · {new Date(createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
        </p>
      </div>

      {/* Score Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
        <div className="rounded-xl p-6 border text-center" style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
          <p className="text-4xl font-bold text-white mb-1">{score}</p>
          <p className="text-xs text-[var(--color-muted)] uppercase tracking-wider">Total Score</p>
        </div>
        <div className="rounded-xl p-6 border text-center" style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
          <p className="text-4xl font-bold text-white mb-1">
            {correctCount}<span className="text-lg text-[var(--color-muted)]">/{totalQuestions}</span>
          </p>
          <p className="text-xs text-[var(--color-muted)] uppercase tracking-wider">Correct</p>
        </div>
        <div className="rounded-xl p-6 border text-center" style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
          <p className={`text-4xl font-bold mb-1 ${accuracy >= 70 ? 'text-green-400' : accuracy >= 40 ? 'text-yellow-400' : 'text-red-400'}`}>
            {accuracy}%
          </p>
          <p className="text-xs text-[var(--color-muted)] uppercase tracking-wider">Accuracy</p>
        </div>
      </div>

      {/* Questions Review */}
      <h2 className="text-lg font-semibold text-white mb-6">Question-by-Question Review</h2>
      <div className="space-y-6">
        {questions.map((q, index) => (
          <div 
            key={index}
            className="rounded-2xl border overflow-hidden"
            style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
          >
            {/* Question header */}
            <div className="p-6 border-b" style={{ borderColor: 'var(--color-border)' }}>
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <span className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm font-bold shrink-0 ${q.isCorrect ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
                    {q.isCorrect ? '✓' : '✗'}
                  </span>
                  <div>
                    <p className="text-sm text-[var(--color-muted)] mb-1">Question {index + 1}</p>
                    <h3 className="text-white font-semibold text-lg leading-relaxed">{q.questionText}</h3>
                  </div>
                </div>
              </div>
            </div>

            {/* Options */}
            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {q.options.map((opt, idx) => {
                const isCorrectOption = opt === q.correctAnswer;
                const isSelected = opt === q.selectedOption;
                let optStyle = { background: 'rgba(255,255,255,0.03)', borderColor: 'var(--color-border)' };
                let icon = null;

                if (isCorrectOption) {
                  optStyle = { background: 'rgba(34,197,94,0.1)', borderColor: 'rgba(34,197,94,0.4)' };
                  icon = <span className="text-green-400 text-sm">✓</span>;
                }
                if (isSelected && !isCorrectOption) {
                  optStyle = { background: 'rgba(239,68,68,0.1)', borderColor: 'rgba(239,68,68,0.4)' };
                  icon = <span className="text-red-400 text-sm">✗</span>;
                }
                if (!q.selectedOption && !isCorrectOption) {
                  // Not answered, dim non-correct
                  optStyle = { ...optStyle, opacity: 0.5 };
                }

                return (
                  <div key={idx} className="flex items-center gap-3 p-3 rounded-xl border" style={optStyle}>
                    <span className="text-xs font-bold text-[var(--color-muted)] w-5">{OPTION_LABELS[idx]}</span>
                    <span className={`flex-1 text-sm ${isCorrectOption ? 'text-green-400 font-medium' : isSelected ? 'text-red-400' : 'text-white'}`}>
                      {opt}
                    </span>
                    {icon}
                  </div>
                );
              })}
            </div>

            {/* Explanation */}
            {q.explanation && (
              <div className="px-6 pb-6">
                <div className="p-4 rounded-xl" style={{ background: 'rgba(124,58,237,0.06)', border: '1px solid rgba(124,58,237,0.15)' }}>
                  <p className="text-xs font-semibold text-[var(--color-primary)] mb-1">💡 Explanation</p>
                  <p className="text-sm text-[var(--color-muted)] leading-relaxed">{q.explanation}</p>
                </div>
              </div>
            )}

            {/* No answer indicator */}
            {!q.selectedOption && (
              <div className="px-6 pb-6">
                <p className="text-xs text-yellow-500">⏰ You did not answer this question</p>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Bottom actions */}
      <div className="mt-10 flex gap-4 justify-center">
        <Link
          to="/history"
          className="px-6 py-3 rounded-xl border border-[var(--color-border)] text-white font-medium hover:bg-white/5 transition-colors"
        >
          View History
        </Link>
        <Link
          to="/dashboard"
          className="px-6 py-3 rounded-xl text-white font-bold hover:opacity-90"
          style={{ background: 'linear-gradient(135deg, var(--color-primary), #9333ea)' }}
        >
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
};

export default Results;
