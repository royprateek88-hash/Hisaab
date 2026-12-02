import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { detectPlatform } from '../lib/platform';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

export function InstallHelperCard() {
  const { t } = useTranslation();
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [dismissed, setDismissed] = useState(false);

  const isStandalone =
    typeof window !== 'undefined' &&
    (window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true);

  const platform = detectPlatform();

  useEffect(() => {
    function handleBeforeInstall(event: Event) {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    }
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  if (isStandalone || dismissed) return null;
  if (platform !== 'ios' && !deferredPrompt) return null;

  return (
    <section className="space-y-3 rounded-card bg-surface p-4 print:hidden">
      <div className="flex items-start gap-2.5">
        <Download className="mt-0.5 h-5 w-5 shrink-0 text-ink" aria-hidden="true" />
        <div className="space-y-1">
          <h2 className="text-label font-semibold text-ink">{t('install.title')}</h2>
          <p className="text-caption text-muted">
            {platform === 'ios' ? t('install.iosBody') : t('install.androidBody')}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {deferredPrompt && (
          <button
            type="button"
            onClick={async () => {
              await deferredPrompt.prompt();
              await deferredPrompt.userChoice;
              setDeferredPrompt(null);
            }}
            className="pressable min-h-[48px] flex-1 rounded-pill bg-ink-fill px-4 text-caption font-medium text-white"
          >
            {t('install.installButton')}
          </button>
        )}
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="pressable min-h-[48px] flex-1 rounded-pill bg-canvas px-4 text-caption font-medium text-ink"
        >
          {t('install.dismiss')}
        </button>
      </div>
    </section>
  );
}
