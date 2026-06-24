import { useSearchParams, Link, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import { createRoom } from '../services/roomService';

const CreateRoom = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [isCreating, setIsCreating] = useState(false);
  const quizId = searchParams.get('quizId');
  const topic  = searchParams.get('topic');

  const handleStartHosting = async () => {
    try {
      setIsCreating(true);
      const res = await createRoom({ quizId });
      const { roomCode } = res.data.data;
      navigate(`/host/lobby/${roomCode}`);
    } catch (err) {
      console.error(err);
      alert('Failed to start hosting. Please try again.');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen px-4">
      <div className="w-full max-w-lg text-center">
        {/* Success indicator */}
        <div
          className="w-20 h-20 rounded-2xl flex items-center justify-center text-4xl mx-auto mb-6"
          style={{ background: 'rgba(34,197,94,0.15)', border: '1px solid rgba(34,197,94,0.3)' }}
        >
          🎉
        </div>

        <h1 className="text-3xl font-bold text-white mb-2">Quiz Created!</h1>
        <p className="text-[var(--color-muted)] text-sm mb-8">
          Your quiz has been saved to the database and is ready to use.
        </p>

        {/* Quiz summary card */}
        {quizId && (
          <div
            className="rounded-xl border p-5 mb-8 text-left"
            style={{ background: 'var(--color-surface)', borderColor: 'var(--color-border)' }}
          >
            <p className="text-xs text-[var(--color-muted)] uppercase tracking-wider mb-3 font-semibold">
              Quiz Details
            </p>
            <div className="space-y-2">
              {topic && (
                <div className="flex items-center justify-between">
                  <span className="text-sm text-[var(--color-muted)]">Topic</span>
                  <span className="text-sm font-medium text-white">{decodeURIComponent(topic)}</span>
                </div>
              )}
              <div className="flex items-center justify-between">
                <span className="text-sm text-[var(--color-muted)]">Quiz ID</span>
                <code
                  className="text-xs font-mono px-2 py-0.5 rounded"
                  style={{ background: 'rgba(255,255,255,0.07)', color: 'var(--color-primary)' }}
                >
                  {quizId}
                </code>
              </div>
            </div>
          </div>
        )}

        {/* Next step notice */}
        <div
          className="rounded-xl p-5 mb-8 border"
          style={{
            background: 'rgba(124,58,237,0.06)',
            borderColor: 'rgba(124,58,237,0.25)',
          }}
        >
          <p className="text-sm font-semibold text-[var(--color-primary)] mb-1">
            🚀 Ready to Host
          </p>
          <p className="text-xs text-[var(--color-muted)] leading-relaxed">
            Click 'Start Hosting' below to generate your 6-digit room code and open the lobby for participants to join.
          </p>
        </div>

        {/* Action buttons */}
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <button
            onClick={handleStartHosting}
            disabled={isCreating || !quizId}
            className="px-6 py-3 rounded-xl text-white font-semibold text-sm transition-all duration-200 hover:opacity-90 disabled:opacity-50"
            style={{ background: 'linear-gradient(135deg, var(--color-primary), #9333ea)' }}
          >
            {isCreating ? 'Generating Code...' : '✨ Start Hosting'}
          </button>
          <Link
            to="/dashboard"
            id="back-to-dashboard-btn"
            className="px-6 py-3 rounded-xl font-semibold text-sm transition-all duration-200 border hover:text-white"
            style={{
              borderColor: 'var(--color-border)',
              color: 'var(--color-muted)',
            }}
          >
            Back to Dashboard
          </Link>
        </div>
      </div>
    </div>
  );
};

export default CreateRoom;
