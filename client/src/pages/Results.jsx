import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getAttemptReview } from '../services/analyticsService';
import { IconCheck, IconX, IconLightbulb, IconClock } from '../components/Icons';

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
        setError(err.response?.data?.error || 'Failed to retrieve assessment results.');
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [attemptId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-[var(--color-muted)] animate-pulse font-mono text-sm">Retrieving granular breakdown...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen px-4">
        <div className="text-center max-w-sm">
          <div className="w-12 h-12 rounded-xl flex items-center justify-center mx-auto mb-4 text-rose-400 bg-rose-400/10 border border-rose-500/20">
            <IconX size={24} />
          </div>
          <p className="text-white font-semibold mb-2">Record Lookup Failed</p>
          <p className="text-[var(--color-muted)] text-xs mb-6">{error}</p>
          <Link to="/dashboard" className="px-6 py-3 rounded-xl border border-[var(--color-border)] text-sm text-white hover:bg-white/5 transition-colors">Return to Dashboard</Link>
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
        <Link to="/dashboard" className="text-xs font-semibold text-[var(--color-muted)] hover:text-white transition-colors mb-4 inline-flex items-center gap-1">
          ← Return to Overview
        </Link>
        <h1 className="text-3xl font-bold text-white tracking-tight mb-1">Session Audit Breakdown</h1>
        <p className="text-[var(--color-muted)] text-xs sm:text-sm capitalize font-mono">
          {topic} · {difficulty} Tier · {new Date(createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
        </p>
      </div>

      {/* Score Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
        <div className="rounded-2xl p-6 border text-center" style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
          <p className="text-4xl font-mono font-extrabold text-white mb-1">{score}</p>
          <p className="text-[10px] font-semibold text-[var(--color-muted)] uppercase tracking-wider">Computed Score</p>
        </div>
        <div className="rounded-2xl p-6 border text-center" style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
          <p className="text-4xl font-mono font-extrabold text-white mb-1">
            {correctCount}<span className="text-lg text-[var(--color-muted)]">/{totalQuestions}</span>
          </p>
          <p className="text-[10px] font-semibold text-[var(--color-muted)] uppercase tracking-wider">Items Correct</p>
        </div>
        <div className="rounded-2xl p-6 border text-center" style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
          <p className={`text-4xl font-mono font-extrabold mb-1 ${accuracy >= 70 ? 'text-emerald-400' : accuracy >= 40 ? 'text-amber-400' : 'text-rose-400'}`}>
            {accuracy}%
          </p>
          <p className="text-[10px] font-semibold text-[var(--color-muted)] uppercase tracking-wider">Overall Precision</p>
        </div>
      </div>

      {/* Questions Review */}
      <h2 className="text-lg font-semibold text-white tracking-tight mb-6">Itemized Response Review</h2>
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
                <div className="flex items-start gap-3.5">
                  <span className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${q.isCorrect ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/10 text-rose-400 border border-rose-500/20'}`}>
                    {q.isCorrect ? <IconCheck size={18} /> : <IconX size={18} />}
                  </span>
                  <div>
                    <p className="text-xs font-mono font-semibold text-[var(--color-muted)] uppercase tracking-wider mb-1">Item {index + 1}</p>
                    <h3 className="text-white font-semibold text-base sm:text-lg leading-snug tracking-tight">{q.questionText}</h3>
                  </div>
                </div>
              </div>
            </div>

            {/* Options */}
            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {q.options.map((opt, idx) => {
                const isCorrectOption = opt === q.correctAnswer;
                const isSelected = opt === q.selectedOption;
                let optStyle = { background: 'rgba(255,255,255,0.02)', borderColor: 'var(--color-border)' };
                let icon = null;

                if (isCorrectOption) {
                  optStyle = { background: 'rgba(34,197,94,0.08)', borderColor: 'rgba(34,197,94,0.35)' };
                  icon = <span className="text-emerald-400 shrink-0"><IconCheck size={16} /></span>;
                }
                if (isSelected && !isCorrectOption) {
                  optStyle = { background: 'rgba(239,68,68,0.08)', borderColor: 'rgba(239,68,68,0.35)' };
                  icon = <span className="text-rose-400 shrink-0"><IconX size={16} /></span>;
                }
                if (!q.selectedOption && !isCorrectOption) {
                  optStyle = { ...optStyle, opacity: 0.4 };
                }

                return (
                  <div key={idx} className="flex items-center gap-3 p-3.5 rounded-xl border" style={optStyle}>
                    <span className="text-xs font-mono font-bold text-[var(--color-muted)] w-5 shrink-0">{OPTION_LABELS[idx]}</span>
                    <span className={`flex-1 text-xs sm:text-sm leading-relaxed ${isCorrectOption ? 'text-emerald-400 font-medium' : isSelected ? 'text-rose-400 font-medium' : 'text-white/90'}`}>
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
                <div className="p-4 rounded-xl border" style={{ background: 'rgba(124,58,237,0.03)', borderColor: 'rgba(124,58,237,0.15)' }}>
                  <p className="text-[11px] font-semibold text-[var(--color-primary)] mb-1.5 uppercase tracking-wider flex items-center gap-1.5">
                    <IconLightbulb size={14} /> Technical Rationale
                  </p>
                  <p className="text-xs sm:text-sm text-[var(--color-muted)] leading-relaxed">{q.explanation}</p>
                </div>
              </div>
            )}

            {/* No answer indicator */}
            {!q.selectedOption && (
              <div className="px-6 pb-6">
                <p className="text-xs text-amber-400 font-medium flex items-center gap-1.5">
                  <IconClock size={14} /> Omitted response — time limit exceeded.
                </p>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Bottom actions */}
      <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
        <Link
          to="/history"
          className="px-8 py-3.5 rounded-xl border border-[var(--color-border)] text-sm text-center text-white font-medium hover:bg-white/5 transition-colors"
        >
          Session History
        </Link>
        <Link
          to="/dashboard"
          className="px-8 py-3.5 rounded-xl text-sm text-center text-white font-semibold transition-all hover:opacity-95 active:scale-[0.98]"
          style={{ background: 'linear-gradient(135deg, var(--color-primary), #9333ea)' }}
        >
          Return to Overview
        </Link>
      </div>
    </div>
  );
};

export default Results;
