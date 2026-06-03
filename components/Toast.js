'use client';
import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';

let toastDispatch = null;

export function useToast() {
  const show = useCallback((msg, type = 'info') => {
    if (toastDispatch) toastDispatch({ msg, type });
  }, []);
  return { show };
}

export function ToastContainer() {
  const [toasts, setToasts] = useState([]);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    toastDispatch = ({ msg, type }) => {
      const id = Date.now();
      setToasts(t => [...t, { id, msg, type }]);
      setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 3500);
    };
    return () => { toastDispatch = null; };
  }, []);

  const icons = { success: '✅', error: '❌', info: 'ℹ️' };

  if (!mounted || typeof window === 'undefined') return null;
  return createPortal(
    <div className="toast-container">
      {toasts.map(t => (
        <div key={t.id} className={`toast ${t.type}`}>
          <span>{icons[t.type] || '•'}</span>
          <span>{t.msg}</span>
        </div>
      ))}
    </div>,
    document.body
  );
}
