import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePhotoUrl } from '../db/hooks';

export interface PhotoViewerModalProps {
  photoId: string | null;
  onClose: () => void;
}

export function PhotoViewerModal({ photoId, onClose }: PhotoViewerModalProps) {
  const { t } = useTranslation();
  const photoUrl = usePhotoUrl(photoId ?? undefined);

  useEffect(() => {
    if (!photoId) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [photoId, onClose]);

  if (!photoId) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t('add.billPhoto')}
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-ink p-5"
      onClick={onClose}
    >
      <button
        type="button"
        onClick={onClose}
        aria-label={t('actions.close')}
        className="pressable absolute right-5 top-5 flex h-12 w-12 items-center justify-center rounded-pill bg-white text-ink"
      >
        <X className="h-6 w-6" />
      </button>

      {photoUrl && (
        <img
          src={photoUrl}
          alt={t('add.billPhoto')}
          className="max-h-[82dvh] max-w-full rounded-tile object-contain"
          onClick={(event) => event.stopPropagation()}
        />
      )}
    </div>,
    document.body,
  );
}
