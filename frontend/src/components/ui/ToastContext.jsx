import React, { createContext, useCallback, useContext, useState } from "react";
import { CheckCircle2, AlertTriangle, XCircle, Info, X } from "lucide-react";
import "./Toast.css";

const ToastContext = createContext(null);

let toastSeq = 1;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    ({ type = "info", title = "", message = "", duration = 4000 } = {}) => {
      const id = toastSeq++;
      setToasts((prev) => [...prev.slice(-4), { id, type, title, message }]);
      if (duration > 0) {
        setTimeout(() => {
          removeToast(id);
        }, duration);
      }
      return id;
    },
    [removeToast]
  );

  const toast = {
    success: (message, title = "Success") => showToast({ type: "success", title, message }),
    error: (message, title = "Error") => showToast({ type: "error", title, message }),
    warning: (message, title = "Notice") => showToast({ type: "warning", title, message }),
    info: (message, title = "Info") => showToast({ type: "info", title, message }),
    show: showToast,
    dismiss: removeToast
  };

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="cos-toast-viewport" role="region" aria-label="Notifications" aria-live="polite">
        {toasts.map((t) => {
          const Icon =
            t.type === "success"
              ? CheckCircle2
              : t.type === "error"
              ? XCircle
              : t.type === "warning"
              ? AlertTriangle
              : Info;
          return (
            <div key={t.id} className={`cos-toast cos-toast-${t.type}`} role="status">
              <div className="cos-toast-icon">
                <Icon size={18} />
              </div>
              <div className="cos-toast-body">
                {t.title && <strong className="cos-toast-title">{t.title}</strong>}
                {t.message && <p className="cos-toast-msg">{t.message}</p>}
              </div>
              <button
                type="button"
                className="cos-toast-close"
                onClick={() => removeToast(t.id)}
                aria-label="Dismiss notification"
              >
                <X size={15} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      success: () => {},
      error: () => {},
      warning: () => {},
      info: () => {},
      show: () => {},
      dismiss: () => {}
    };
  }
  return ctx;
}
