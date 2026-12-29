import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { useApp } from '../../context/AppContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useApp();
  if (!toasts.length) return null;

  return (
    <div className="toast-container" aria-live="polite">
      {toasts.map((t) => {
        const Icon = t.type === 'error' ? AlertCircle : t.type === 'info' ? Info : CheckCircle2;
        const iconColor = t.type === 'error' ? '#FCA5A5' : t.type === 'info' ? '#93C5FD' : '#6EE7B7';
        return (
          <div key={t.id} className={`toast ${t.type}`}>
            <Icon size={18} style={{ color: iconColor, flexShrink: 0, marginTop: 1 }} />
            <div style={{ flex: 1, lineHeight: 1.4 }}>{t.message}</div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              style={{ background: 'transparent', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: 0 }}
              aria-label="Dismiss notification"
            >
              <X size={15} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
