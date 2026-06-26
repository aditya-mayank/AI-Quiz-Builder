import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { generateQuiz } from '../services/quizService';
import { useToast } from '../components/Toast';
import { IconSearch, IconBrain, IconShieldCheck, IconSparkles, IconLightbulb } from '../components/Icons';

// ── Loading step messages cycling during generation ─────────────────────────
const LOADING_STEPS = [
  { Icon: IconSearch,      text: 'Analyzing topic space...' },
  { Icon: IconBrain,       text: 'Synthesizing assessment items...' },
  { Icon: IconShieldCheck, text: 'Validating difficulty balance...' },
];

const DIFFICULTIES = [
  { value: 'easy',   label: 'Easy',   color: '#22c55e', desc: 'Standard foundational concepts' },
  { value: 'medium', label: 'Medium', color: '#f59e0b', desc: 'Balanced multi-step reasoning'  },
  { value: 'hard',   label: 'Hard',   color: '#ef4444', desc: 'Advanced edge cases & depth'    },
  { value: 'mixed',  label: 'Mixed',  color: '#a855f7', desc: 'Varied adaptive tiers'          },
];

// ── Skeleton loader shown while generating ───────────────────────────────────
const GeneratingSkeleton = ({ step }) => {
  const ActiveIcon = LOADING_STEPS[step]?.Icon || IconSparkles;
  return (
    <div className="flex flex-col items-center gap-8 py-10">
      {/* Animated orb */}
      <div className="relative flex items-center justify-center">
        <div
          className="w-24 h-24 rounded-full animate-pulse"
          style={{
            background: 'radial-gradient(circle, rgba(124,58,237,0.5) 0%, rgba(124,58,237,0.05) 70%)',
            boxShadow: '0 0 40px rgba(124,58,237,0.3)',
          }}
        />
        <div
          className="absolute inset-0 w-24 h-24 rounded-full border-2 border-t-transparent animate-spin"
          style={{ borderColor: 'var(--color-primary)', borderTopColor: 'transparent' }}
        />
        <div className="absolute text-[var(--color-primary)]">
          <ActiveIcon size={32} />
        </div>
      </div>

      {/* Step text */}
      <div className="text-center">
        <p className="text-white font-semibold text-base tracking-tight mb-1 flex items-center justify-center gap-2">
          <ActiveIcon size={18} className="text-[var(--color-primary)]" />
          {LOADING_STEPS[step]?.text}
        </p>
        <p className="text-[var(--color-muted)] text-xs">Automated synthesis in progress...</p>
      </div>

      {/* Step dots */}
      <div className="flex gap-2">
        {LOADING_STEPS.map((_, i) => (
          <div
            key={i}
            className={`h-1.5 rounded-full transition-all duration-300 ${i === step ? 'w-8 bg-[var(--color-primary)]' : 'w-1.5 bg-white/20'}`}
          />
        ))}
      </div>
    </div>
  );
};

// ── Main component ────────────────────────────────────────────────────────────
const CreateQuiz = () => {
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState({
    topic: '',
    difficulty: 'medium',
    questionCount: 5,
  });
  const [isGenerating, setIsGenerating]   = useState(false);
  const [loadingStep, setLoadingStep]     = useState(0);

  // Advance the loading step message every 4 seconds
  useEffect(() => {
    let interval;
    if (isGenerating) {
      interval = setInterval(() => {
        setLoadingStep((s) => (s + 1) % LOADING_STEPS.length);
      }, 4000);
    } else {
      setLoadingStep(0);
    }
    return () => clearInterval(interval);
  }, [isGenerating]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.topic.trim()) {
      toast.error('Please enter a topic before generating.', 'Missing Parameters');
      return;
    }
    setIsGenerating(true);

    try {
      const res = await generateQuiz({
        topic:         form.topic.trim(),
        difficulty:    form.difficulty,
        questionCount: form.questionCount,
      });
      navigate(`/room/create?quizId=${res.data.quizId}&topic=${encodeURIComponent(res.data.topic)}`);
    } catch (err) {
      const message = err.response?.data?.error || 'Generation failed. Please retry.';
      toast.error(message, 'Synthesis Error');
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
              className="w-10 h-10 rounded-xl flex items-center justify-center text-[var(--color-primary)] bg-[var(--color-primary)]/10 border border-[var(--color-primary)]/20"
            >
              <IconSparkles size={20} />
            </div>
            <h1 className="text-2xl font-bold text-white tracking-tight">Generate Question Set</h1>
          </div>
          <p className="text-[var(--color-muted)] text-xs sm:text-sm pl-[52px]">
            Define your topic parameters to automatically construct structured assessments.
          </p>
        </div>

        {/* Card Container */}
        <div
          className="rounded-2xl border p-6 sm:p-8 relative overflow-hidden transition-all duration-300"
          style={{
            background: 'var(--color-surface)',
            borderColor: 'var(--color-border)',
          }}
        >
          {isGenerating ? (
            <GeneratingSkeleton step={loadingStep} />
          ) : (
            <form onSubmit={handleSubmit} id="create-quiz-form" className="flex flex-col gap-7">

              {/* ── Topic Input ─────────────────────────────────────────── */}
              <div className="flex flex-col gap-2">
                <label htmlFor="quiz-topic" className="text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">
                  Topic Specification <span className="text-rose-400">*</span>
                </label>
                <textarea
                  id="quiz-topic"
                  rows={3}
                  placeholder="e.g. Asynchronous event loops in Node.js, distributed consensus algorithms, or cellular respiration"
                  value={form.topic}
                  onChange={(e) => setForm({ ...form, topic: e.target.value })}
                  disabled={isGenerating}
                  className="w-full px-4 py-3 rounded-xl bg-black/20 border border-[var(--color-border)] text-white placeholder-[var(--color-muted)] text-sm focus:outline-none focus:border-[var(--color-primary)] transition-colors resize-none"
                />
                <span className="text-[11px] text-[var(--color-muted)]">
                  Granular prompts produce higher quality question sets.
                </span>
              </div>

              {/* ── Difficulty Selection ─────────────────────────────────── */}
              <div className="flex flex-col gap-2">
                <label className="text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">
                  Difficulty Tier
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {DIFFICULTIES.map((d) => {
                    const selected = form.difficulty === d.value;
                    return (
                      <button
                        type="button"
                        key={d.value}
                        onClick={() => setForm({ ...form, difficulty: d.value })}
                        disabled={isGenerating}
                        className={`p-3.5 rounded-xl border text-left transition-all duration-200 flex flex-col gap-1 ${
                          selected
                            ? 'border-opacity-100 bg-white/5 shadow-lg'
                            : 'border-[var(--color-border)] hover:border-opacity-60 opacity-60 hover:opacity-100'
                        }`}
                        style={{
                          borderColor: selected ? d.color : 'var(--color-border)',
                          boxShadow: selected ? `0 0 16px ${d.color}22` : 'none',
                        }}
                      >
                        <span className="text-xs font-bold capitalize" style={{ color: selected ? d.color : 'white' }}>
                          {d.label}
                        </span>
                        <span className="text-[10px] text-[var(--color-muted)] hidden sm:block leading-tight">
                          {d.desc}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* ── Question Count Slider ─────────────────────────────────── */}
              <div className="flex flex-col gap-3">
                <div className="flex justify-between items-center">
                  <label htmlFor="question-count" className="text-xs font-semibold uppercase tracking-wider text-[var(--color-muted)]">
                    Item Count
                  </label>
                  <span
                    className="px-2.5 py-0.5 rounded-md text-xs font-mono font-bold"
                    style={{ background: 'rgba(124,58,237,0.15)', color: 'var(--color-primary)' }}
                  >
                    {form.questionCount} Items
                  </span>
                </div>
                <input
                  id="question-count"
                  type="range"
                  min="3"
                  max="10"
                  value={form.questionCount}
                  onChange={(e) => setForm({ ...form, questionCount: Number(e.target.value) })}
                  disabled={isGenerating}
                  className="w-full accent-[var(--color-primary)] cursor-pointer h-1.5 bg-white/10 rounded-lg"
                />
                <div className="flex justify-between text-[10px] font-mono text-[var(--color-muted)]">
                  <span>3</span>
                  <span>5</span>
                  <span>10</span>
                </div>
              </div>

              {/* ── Submit Button ─────────────────────────────────────────── */}
              <button
                type="submit"
                id="generate-quiz-btn"
                disabled={isGenerating || !form.topic.trim()}
                className="w-full py-4 rounded-xl text-white font-semibold text-sm transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-40 hover:opacity-95 hover:scale-[1.01] active:scale-[0.99]"
                style={{
                  background: 'linear-gradient(135deg, var(--color-primary), #9333ea)',
                  boxShadow: '0 4px 24px rgba(124,58,237,0.25)',
                }}
              >
                <IconSparkles size={18} />
                Generate Question Set
              </button>
            </form>
          )}
        </div>

        {/* Tips section */}
        {!isGenerating && (
          <div
            className="mt-6 rounded-xl p-5 border"
            style={{ background: 'rgba(124,58,237,0.03)', borderColor: 'rgba(124,58,237,0.15)' }}
          >
            <p className="text-[11px] font-semibold text-[var(--color-primary)] mb-2.5 uppercase tracking-wider flex items-center gap-1.5">
              <IconLightbulb size={14} /> Prompt Engineering Guidelines
            </p>
            <ul className="space-y-1.5">
              {[
                'Specify precise technologies or frameworks rather than generic domains.',
                'Higher item counts increase assessment breadth across subtopics.',
                'Hard difficulty enforces multi-step analysis and boundary conditions.',
              ].map((tip, i) => (
                <li key={i} className="flex items-start gap-2 text-xs text-[var(--color-muted)]">
                  <span className="text-[var(--color-primary)] opacity-75">•</span>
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
