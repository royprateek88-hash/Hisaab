import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useTranslation } from 'react-i18next';

export interface SnackbarProps {
  open: boolean;
  message: string;
  onUndo?: () => void;
  onClose: () => void;
  durationMs?: number;
}

export function Snackbar({
  open,
  message,
  onUndo,
  onClose,
  durationMs = 6000,
}: SnackbarProps) {
  const { t } = useTranslation();

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(onClose, durationMs);
    return () => window.clearTimeout(timer);
  }, [open, durationMs, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      role="status"
      aria-live="polite"
      className="animate-snackbar-in fixed bottom-24 left-1/2 z-50 flex w-[calc(100%-40px)] max-w-[400px] -translate-x-1/2 items-center justify-between gap-3 rounded-pill bg-ink-fill px-5 py-3 text-white shadow-float"
    >
      <span className="text-label font-normal leading-snug">{message}</span>
      {onUndo && (
        <button
          type="button"
          onClick={() => {
            onUndo();
            onClose();
          }}
          className="pressable min-h-[48px] shrink-0 rounded-pill px-3 text-label font-semibold text-lime"
        >
          {t('actions.undo')}
        </button>
      )}
    </div>,
    document.body,
  );
}
