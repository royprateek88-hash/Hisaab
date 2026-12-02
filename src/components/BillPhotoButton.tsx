import { Paperclip } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { usePhotoUrl } from '../db/hooks';

export interface BillPhotoButtonProps {
  photoId?: string;
  tone?: 'dark' | 'light';
  onView: (photoId: string) => void;
}

export function BillPhotoButton({ photoId, tone = 'light', onView }: BillPhotoButtonProps) {
  const { t } = useTranslation();
  const url = usePhotoUrl(photoId);

  if (!photoId) return null;

  const toneClass =
    tone === 'dark'
      ? 'border border-white/25 bg-white/10 text-white'
      : 'border border-black/15 bg-white text-ink';

  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onView(photoId);
      }}
      className={`pressable mt-1.5 inline-flex min-h-[40px] items-center gap-2 rounded-pill px-3 py-1 text-caption font-medium ${toneClass}`}
    >
      {url ? (
        <img
          src={url}
          alt=""
          className="h-6 w-6 rounded-pill object-cover"
          aria-hidden="true"
        />
      ) : null}
      <Paperclip className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{t('add.viewBill')}</span>
    </button>
  );
}
