import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { createRoom } from '../services/roomService';
import { useToast } from '../components/Toast';
import { IconCheck, IconRocket, IconSparkles } from '../components/Icons';

const getLocalISOString = (mins) => {
  const d = new Date(Date.now() + mins * 60000);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};

const CreateRoom = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [isCreating, setIsCreating] = useState(false);
  const [scheduledTime, setScheduledTime] = useState(getLocalISOString(1));
  const quizId = searchParams.get('quizId');
  const topic  = searchParams.get('topic');

  const handleStartHosting = async () => {
    try {
      setIsCreating(true);
      const res = await createRoom({ quizId, scheduledStartTime: new Date(scheduledTime).toISOString() });
      const { roomCode } = res.data.data;
      navigate(`/host/lobby/${roomCode}`);
    } catch (err) {
      console.error(err);
      toast.error('Failed to initialize session lobby. Please retry.', 'Hosting Error');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen px-4 py-10">
      <div className="w-full max-w-lg text-center">
        <div className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-6 text-emerald-400 bg-emerald-400/10 border border-emerald-500/20">
          <IconCheck size={32} />
        </div>

        <h1 className="text-3xl font-bold text-white tracking-tight mb-2">Assessment Ready</h1>
        <p className="text-[var(--color-muted)] text-sm mb-8">
          Your question set has been persisted and validated in the database.
        </p>

        {quizId && (
          <div className="rounded-2xl border p-6 mb-8 text-left" style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
            <p className="text-xs text-[var(--color-muted)] uppercase tracking-wider mb-3 font-semibold">
              Parameter Summary
            </p>
            <div className="space-y-3">
              {topic && (
                <div className="flex items-center justify-between">
                  <span className="text-xs sm:text-sm text-[var(--color-muted)]">Subject Area</span>
                  <span className="text-xs sm:text-sm font-medium text-white text-right max-w-[240px] truncate">{decodeURIComponent(topic)}</span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-xs sm:text-sm text-[var(--color-muted)]">Reference ID</span>
                <code className="text-xs font-mono font-bold px-2.5 py-1 rounded-md" style={{ background: 'rgba(255,255,255,0.05)', color: 'var(--color-primary)' }}>
                  {quizId}
                </code>
              </div>
            </div>
          </div>
        )}

        {/* Schedule Picker */}
        <div className="rounded-2xl border p-6 mb-8 text-left" style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}>
          <label htmlFor="schedule-picker" className="block text-xs text-[var(--color-muted)] uppercase tracking-wider mb-2 font-semibold">
            Scheduled Contest Launch Time
          </label>
          <input
            id="schedule-picker"
            type="datetime-local"
            value={scheduledTime}
            onChange={(e) => setScheduledTime(e.target.value)}
            className="w-full px-4 py-3 rounded-xl bg-black/30 border border-[var(--color-border)] text-white font-mono text-sm focus:outline-none focus:border-[var(--color-primary)] transition-colors"
          />
          <p className="text-[11px] text-[var(--color-muted)] mt-2">
            The contest will launch automatically for all participants at this exact timestamp.
          </p>
        </div>

        <div className="rounded-2xl p-6 mb-8 border text-left flex items-start gap-4" style={{ background: 'rgba(124,58,237,0.03)', borderColor: 'rgba(124,58,237,0.2)' }}>
          <div className="p-2.5 rounded-xl bg-[var(--color-primary)]/10 text-[var(--color-primary)] shrink-0">
            <IconRocket size={20} />
          </div>
          <div>
            <p className="text-sm font-semibold text-white mb-1">
              Live Tournament Deployment
            </p>
            <p className="text-xs text-[var(--color-muted)] leading-relaxed">
              Click 'Initialize Lobby' below to publish your assessment to the public discovery feed and open WebSocket intake.
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={handleStartHosting}
            disabled={isCreating || !quizId}
            className="flex items-center justify-center gap-2 px-8 py-4 rounded-xl text-white font-semibold text-sm transition-all duration-200 hover:opacity-95 hover:scale-[1.01] active:scale-[0.99] disabled:opacity-40"
            style={{ background: 'linear-gradient(135deg, var(--color-primary), #9333ea)', boxShadow: '0 4px 20px rgba(124,58,237,0.25)' }}
          >
            <IconSparkles size={18} />
            {isCreating ? 'Publishing...' : 'Publish Tournament Arena'}
          </button>
          <Link to="/dashboard" className="px-6 py-4 rounded-xl font-medium text-sm transition-all duration-200 border hover:bg-white/5 hover:text-white" style={{ borderColor: 'var(--color-border)', color: 'var(--color-muted)' }}>
            Return to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
};

export default CreateRoom;
