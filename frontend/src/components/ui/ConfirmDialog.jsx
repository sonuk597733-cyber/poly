import React, { useEffect } from "react";
import { AlertTriangle, X } from "lucide-react";
import "./ConfirmDialog.css";

export default function ConfirmDialog({
  open,
  title = "Confirm Action",
  message = "Are you sure you want to proceed?",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "danger",
  loading = false,
  onConfirm,
  onCancel
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape" && !loading) onCancel?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, loading, onCancel]);

  if (!open) return null;

  return (
    <div className="cos-confirm-backdrop" role="presentation" onClick={() => !loading && onCancel?.()}>
      <div
        className="cos-confirm-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="cos-confirm-title"
        aria-describedby="cos-confirm-msg"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="cos-confirm-header">
          <div className={`cos-confirm-icon cos-confirm-icon-${variant}`}>
            <AlertTriangle size={20} />
          </div>
          <div className="cos-confirm-headings">
            <h3 id="cos-confirm-title">{title}</h3>
            <p id="cos-confirm-msg">{message}</p>
          </div>
          <button
            type="button"
            className="cos-confirm-close"
            onClick={onCancel}
            disabled={loading}
            aria-label="Close dialog"
          >
            <X size={16} />
          </button>
        </div>
        <div className="cos-confirm-actions">
          <button
            type="button"
            className="cos-confirm-btn-cancel"
            onClick={onCancel}
            disabled={loading}
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`cos-confirm-btn-ok cos-confirm-btn-${variant}`}
            onClick={onConfirm}
            disabled={loading}
          >
            {loading ? "Processing..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
