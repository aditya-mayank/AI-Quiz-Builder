import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { generateQuiz } from '../services/quizService';

// ── Loading step messages cycling during generation ─────────────────────────
const LOADING_STEPS = [
  { icon: '🔍', text: 'Analyzing topic...' },
  { icon: '🧠', text: 'AI is crafting your questions...' },
  { icon: '✅', text: 'Validating & saving quiz...' },
];

const DIFFICULTIES = [
  { value: 'easy',   label: 'Easy',   color: '#22c55e', desc: 'Great for beginners'   },
  { value: 'medium', label: 'Medium', color: '#f59e0b', desc: 'Balanced challenge'    },
  { value: 'hard',   label: 'Hard',   color: '#ef4444', desc: 'For the experts'       },
];

// ── Skeleton loader shown while generating ───────────────────────────────────
const GeneratingSkeleton = ({ step }) => (
  <div className="flex flex-col items-center gap-8 py-8">
    {/* Animated orb */}
    <div className="relative">
      <div
        className="w-24 h-24 rounded-full animate-pulse"
        style={{
          background: 'radial-gradient(circle, rgba(124,58,237,0.6) 0%, rgba(124,58,237,0.1) 70%)',
          boxShadow: '0 0 40px rgba(124,58,237,0.4)',
        }}
      />
      <div
        className="absolute inset-0 w-24 h-24 rounded-full border-4 border-t-transparent animate-spin"
        style={{ borderColor: 'var(--color-primary)', borderTopColor: 'transparent' }}
      />
      <span className="absolute inset-0 flex items-center justify-center text-3xl">✨</span>
    </div>

    {/* Step text */}
    <div className="text-center">
      <p className="text-white font-semibold text-lg mb-1">
        {LOADING_STEPS[step]?.icon} {LOADING_STEPS[step]?.text}
      </p>
      <p className="text-[var(--color-muted)] text-sm">This usually takes 5–15 seconds</p>
    </div>

    {/* Step dots */}
    <div className="flex gap-2">
      {LOADING_STEPS.map((s, i) => (
        <div
          key={i}
          className="rounded-full transition-all duration-500"
          style={{
            width: i === step ? '24px' : '8px',
            height: '8px',
            background: i <= step ? 'var(--color-primary)' : 'rgba(255,255,255,0.15)',
          }}
        />
      ))}
    </div>

    {/* Skeleton question cards */}
    <div className="w-full space-y-3">
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="rounded-xl p-4 border animate-pulse"
          style={{
            background: 'rgba(255,255,255,0.03)',
            borderColor: 'var(--color-border)',
            opacity: 1 - i * 0.2,
          }}
        >
          <div className="h-3 rounded-full mb-3" style={{ background: 'rgba(255,255,255,0.1)', width: `${85 - i * 10}%` }} />
          <div className="grid grid-cols-2 gap-2">
            {[1, 2, 3, 4].map((j) => (
              <div key={j} className="h-2.5 rounded-full" style={{ background: 'rgba(255,255,255,0.06)' }} />
            ))}
          </div>
        </div>
      ))}
    </div>
  </div>
);

// ── Main component ────────────────────────────────────────────────────────────
const CreateQuiz = () => {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    topic: '',
    difficulty: 'medium',
    questionCount: 5,
  });
  const [isGenerating, setIsGenerating]   = useState(false);
  const [loadingStep, setLoadingStep]     = useState(0);
  const [error, setError]                 = useState('');

  // Advance the loading step message every 4 seconds
  useEffect(() => {
    if (!isGenerating) return;
    setLoadingStep(0);
    const timer1 = setTimeout(() => setLoadingStep(1), 4000);
    const timer2 = setTimeout(() => setLoadingStep(2), 9000);
    return () => { clearTimeout(timer1); clearTimeout(timer2); };
  }, [isGenerating]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.topic.trim()) {
      setError('Please enter a quiz topic.');
      return;
    }
    setError('');
    setIsGenerating(true);

    try {
      const res = await generateQuiz({
        topic:         form.topic.trim(),
        difficulty:    form.difficulty,
        questionCount: form.questionCount,
      });
      // Redirect to the Room Creation screen, passing the quizId in the URL
      navigate(`/room/create?quizId=${res.data.quizId}&topic=${encodeURIComponent(res.data.topic)}`);
    } catch (err) {
      setError(err.response?.data?.error || 'Generation failed. Please try again.');
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen flex items-start justify-center px-4 py-10">
      <div className="w-full max-w-xl">

        {/* Page Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div
              className="w-10 h-10 rounded-xl flex items-center justify-center text-xl"
              style={{ background: 'rgba(124,58,237,0.2)' }}
            >
              ✨
            </div>
            <h1 className="text-2xl font-bold text-white">Create a Quiz</h1>
          </div>
          <p className="text-[var(--color-muted)] text-sm pl-[52px]">
            Describe your topic and let AI generate perfectly structured questions.
          </p>
        </div>

        {/* Card */}
        <div
          className="rounded-2xl border p-8"
          style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
        >
          {isGenerating ? (
            <GeneratingSkeleton step={loadingStep} />
          ) : (
            <form onSubmit={handleSubmit} id="create-quiz-form" className="flex flex-col gap-7">

              {/* Error banner */}
              {error && (
                <div
                  className="px-4 py-3 rounded-lg text-sm text-red-300 border border-red-500/30"
                  style={{ background: 'rgba(239,68,68,0.1)' }}
                >
                  {error}
                </div>
              )}

              {/* ── Topic Input ─────────────────────────────────────────── */}
              <div className="flex flex-col gap-2">
                <label htmlFor="quiz-topic" className="text-sm font-semibold text-white">
                  Quiz Topic
                </label>
                <p className="text-xs text-[var(--color-muted)] -mt-1">
                  Be specific for better results. e.g. "React Hooks in functional components"
                </p>
                <textarea
                  id="quiz-topic"
                  rows={3}
                  value={form.topic}
                  onChange={(e) => setForm((p) => ({ ...p, topic: e.target.value }))}
                  placeholder="e.g. Data Structures and Algorithms, The French Revolution, Organic Chemistry..."
                  className="w-full px-4 py-3 rounded-xl text-white text-sm outline-none resize-none transition-all duration-200 leading-relaxed"
                  style={{
                    background: 'rgba(255,255,255,0.04)',
                    border: '1.5px solid var(--color-border)',
                  }}
                  onFocus={(e) => (e.target.style.borderColor = 'var(--color-primary)')}
                  onBlur={(e) => (e.target.style.borderColor = 'var(--color-border)')}
                />
              </div>

              {/* ── Difficulty ──────────────────────────────────────────── */}
              <div className="flex flex-col gap-3">
                <label className="text-sm font-semibold text-white">Difficulty</label>
                <div className="grid grid-cols-3 gap-3">
                  {DIFFICULTIES.map((d) => {
                    const isSelected = form.difficulty === d.value;
                    return (
                      <button
                        key={d.value}
                        type="button"
                        id={`difficulty-${d.value}`}
                        onClick={() => setForm((p) => ({ ...p, difficulty: d.value }))}
                        className="rounded-xl py-3 px-2 flex flex-col items-center gap-1 transition-all duration-200 border"
                        style={{
                          background: isSelected ? `${d.color}18` : 'rgba(255,255,255,0.03)',
                          borderColor: isSelected ? d.color : 'var(--color-border)',
                          boxShadow:   isSelected ? `0 0 12px ${d.color}30` : 'none',
                        }}
                      >
                        <span
                          className="text-sm font-bold"
                          style={{ color: isSelected ? d.color : 'var(--color-muted)' }}
                        >
                          {d.label}
                        </span>
                        <span className="text-[10px]" style={{ color: isSelected ? d.color : 'rgba(255,255,255,0.3)' }}>
                          {d.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* ── Question Count Slider ───────────────────────────────── */}
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <label htmlFor="question-count" className="text-sm font-semibold text-white">
                    Number of Questions
                  </label>
                  <span
                    className="text-lg font-bold tabular-nums"
                    style={{ color: 'var(--color-primary)' }}
                  >
                    {form.questionCount}
                  </span>
                </div>

                {/* Custom slider */}
                <div className="relative">
                  <input
                    id="question-count"
                    type="range"
                    min={1}
                    max={20}
                    value={form.questionCount}
                    onChange={(e) => setForm((p) => ({ ...p, questionCount: Number(e.target.value) }))}
                    className="w-full h-2 rounded-full appearance-none cursor-pointer"
                    style={{
                      background: `linear-gradient(to right, var(--color-primary) 0%, var(--color-primary) ${(form.questionCount - 1) / 19 * 100}%, rgba(255,255,255,0.1) ${(form.questionCount - 1) / 19 * 100}%, rgba(255,255,255,0.1) 100%)`,
                    }}
                  />
                </div>
                <div className="flex justify-between text-xs text-[var(--color-muted)]">
                  <span>1 question</span>
                  <span>20 questions</span>
                </div>

                {/* Estimated time */}
                <p className="text-xs text-[var(--color-muted)] text-center">
                  Estimated generation time:{' '}
                  <span className="text-white font-medium">
                    {form.questionCount <= 5 ? '5–10s' : form.questionCount <= 10 ? '10–20s' : '20–30s'}
                  </span>
                </p>
              </div>

              {/* ── Generate Button ─────────────────────────────────────── */}
              <button
                id="generate-quiz-btn"
                type="submit"
                className="w-full py-4 rounded-xl text-white font-bold text-base transition-all duration-200 hover:opacity-90 active:scale-[0.98] flex items-center justify-center gap-2"
                style={{
                  background: 'linear-gradient(135deg, var(--color-primary), #9333ea)',
                  boxShadow: '0 4px 24px rgba(124,58,237,0.35)',
                }}
              >
                <span>✨</span>
                Generate Quiz
              </button>
            </form>
          )}
        </div>

        {/* Tips section */}
        {!isGenerating && (
          <div
            className="mt-6 rounded-xl p-5 border"
            style={{ background: 'rgba(124,58,237,0.06)', borderColor: 'rgba(124,58,237,0.2)' }}
          >
            <p className="text-xs font-semibold text-[var(--color-primary)] mb-3 uppercase tracking-wider">
              💡 Tips for great quizzes
            </p>
            <ul className="space-y-1.5">
              {[
                'Be specific: "React useState and useEffect hooks" beats "React"',
                'More questions = more variety in the quiz game',
                'Hard difficulty produces deeper, nuanced questions',
              ].map((tip, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-[var(--color-muted)]">
                  <span style={{ color: 'var(--color-primary)' }}>→</span>
                  {tip}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

export default CreateQuiz;
