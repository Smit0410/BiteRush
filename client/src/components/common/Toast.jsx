import { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from 'lucide-react';

export const ToastContext = createContext(null);

const toastStyles = {
  success: {
    bg: 'bg-green-50 border-green-200 text-green-800',
    icon: <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0" />,
  },
  error: {
    bg: 'bg-red-50 border-red-200 text-red-800',
    icon: <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />,
  },
  warning: {
    bg: 'bg-yellow-50 border-yellow-200 text-yellow-800',
    icon: <AlertTriangle className="w-5 h-5 text-yellow-500 shrink-0" />,
  },
  info: {
    bg: 'bg-amber-50 border-amber-200 text-amber-800',
    icon: <Info className="w-5 h-5 text-amber-500 shrink-0" />,
  },
};

/**
 * Single-message toast used by individual pages:
 *   {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
 * It floats above the page and dismisses itself after `duration`.
 * The app-wide queue lives in ToastProvider below.
 */
export const Toast = ({ message, type = 'success', onClose, duration = 4000 }) => {
  const [visible, setVisible] = useState(true);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    setVisible(true);
    const timer = setTimeout(() => {
      setVisible(false);
      onCloseRef.current?.();
    }, duration);
    return () => clearTimeout(timer);
  }, [message, type, duration]);

  if (!message || !visible) return null;

  const style = toastStyles[type] || toastStyles.info;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-4 top-5 z-[100] mx-auto w-auto max-w-sm animate-toast-in sm:inset-x-auto sm:right-5 sm:mx-0"
    >
      <div className={`flex items-start gap-3 rounded-xl border p-4 shadow-lg ${style.bg}`}>
        {style.icon}
        <p className="flex-1 pt-0.5 text-sm font-medium">{message}</p>
        <button
          type="button"
          onClick={() => {
            setVisible(false);
            onCloseRef.current?.();
          }}
          className="-mr-1 -mt-1 rounded p-1 text-current/60 transition-colors hover:text-current"
          aria-label="Dismiss message"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random().toString(36).substring(2, 7);
    setToasts((prev) => [...prev, { id, message, type }]);

    setTimeout(() => {
      removeToast(id);
    }, 3000);
  }, [removeToast]);

  return (
    <ToastContext.Provider value={{ addToast, removeToast }}>
      {children}
      <div className="fixed bottom-4 left-4 right-4 z-50 flex flex-col gap-2.5 pointer-events-none sm:bottom-5 sm:left-auto sm:right-5 sm:w-full sm:max-w-sm">
        {toasts.map((toast) => {
          const style = toastStyles[toast.type] || toastStyles.info;
          return (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-start gap-3 p-4 rounded-xl border shadow-lg transition-all duration-300 animate-slide-in ${style.bg}`}
            >
              {style.icon}
              <p className="text-sm font-medium flex-1 pt-0.5">{toast.message}</p>
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                className="text-gray-400 hover:text-gray-600 transition-colors p-0.5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};

export default Toast;
