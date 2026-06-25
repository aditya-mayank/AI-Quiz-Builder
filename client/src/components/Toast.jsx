import { createContext, useContext, useState, useCallback, useRef } from 'react';

// ── Context ────────────────────────────────────────────────────────────────
const ToastContext = createContext(null);

// ── Types
// type: 'success' | 'error' | 'info' | 'warning'

const ICONS = {
  success: '✓',
  error:   '✕',
  warning: '⚠',
  info:    'ℹ',
};

const STYLES = {
  success: { bar: '#22c55e', bg: 'rgba(34,197,94,0.12)',  border: 'rgba(34,197,94,0.3)',  text: '#86efac' },
  error:   { bar: '#ef4444', bg: 'rgba(239,68,68,0.12)',  border: 'rgba(239,68,68,0.3)',  text: '#fca5a5' },
  warning: { bar: '#eab308', bg: 'rgba(234,179,8,0.12)',  border: 'rgba(234,179,8,0.3)',  text: '#fde68a' },
  info:    { bar: '#3b82f6', bg: 'rgba(59,130,246,0.12)', border: 'rgba(59,130,246,0.3)', text: '#93c5fd' },
};

// ── Individual Toast ───────────────────────────────────────────────────────
const ToastItem = ({ toast, onRemove }) => {
  const style = STYLES[toast.type] || STYLES.info;

  return (
    <div
      className="flex items-start gap-3 px-4 py-3 rounded-xl border shadow-lg max-w-sm w-full"
      style={{
        background: style.bg,
        borderColor: style.border,
        borderLeft: `3px solid ${style.bar}`,
        animation: 'slideInRight 0.25s ease',
      }}
    >
      <span
        className="w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold shrink-0 mt-0.5"
        style={{ background: style.bar, color: '#000' }}
      >
        {ICONS[toast.type]}
      </span>
      <div className="flex-1 min-w-0">
        {toast.title && (
          <p className="text-sm font-semibold text-white mb-0.5">{toast.title}</p>
        )}
        <p className="text-xs leading-relaxed" style={{ color: style.text }}>
          {toast.message}
        </p>
      </div>
      <button
        onClick={() => onRemove(toast.id)}
        className="text-xs opacity-50 hover:opacity-100 transition-opacity shrink-0 mt-0.5 text-white"
        aria-label="Close"
      >
        ✕
      </button>
    </div>
  );
};

// ── Provider ───────────────────────────────────────────────────────────────
export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const timeoutsRef = useRef({});

  const remove = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
    if (timeoutsRef.current[id]) {
      clearTimeout(timeoutsRef.current[id]);
      delete timeoutsRef.current[id];
    }
  }, []);

  const toast = useCallback(({ type = 'info', title, message, duration = 4500 }) => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-4), { id, type, title, message }]); // max 5 toasts
    timeoutsRef.current[id] = setTimeout(() => remove(id), duration);
    return id;
  }, [remove]);

  // Convenience shortcuts
  toast.success = (message, title) => toast({ type: 'success', title, message });
  toast.error   = (message, title) => toast({ type: 'error',   title, message, duration: 6000 });
  toast.warning = (message, title) => toast({ type: 'warning', title, message });
  toast.info    = (message, title) => toast({ type: 'info',    title, message });

  return (
    <ToastContext.Provider value={toast}>
      {children}
      {/* Toast Container — fixed bottom-right */}
      <div
        className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-3 pointer-events-none"
        aria-live="polite"
      >
        {toasts.map((t) => (
          <div key={t.id} className="pointer-events-auto">
            <ToastItem toast={t} onRemove={remove} />
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

// ── Hook ───────────────────────────────────────────────────────────────────
export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
};
