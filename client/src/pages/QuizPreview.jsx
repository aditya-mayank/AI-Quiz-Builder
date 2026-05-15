import { useParams } from 'react-router-dom';

const QuizPreview = () => {
  const { id } = useParams();

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="text-center p-8 rounded-xl border border-[var(--color-border)] bg-[var(--color-surface)]">
        <h2 className="text-3xl font-bold text-white mb-2">Quiz Preview</h2>
        <p className="text-[var(--color-muted)]">Quiz ID: {id}</p>
      </div>
    </div>
  );
};

export default QuizPreview;
