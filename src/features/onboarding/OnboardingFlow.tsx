import { useState } from 'react';
import { BookOpenText, Globe, Smartphone, Type } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAppSettings } from '../../app/appSettingsContext';
import { Button } from '../../components/Button';
import { ProgressBar } from '../../components/ProgressBar';
import { setOnboardingDone, setUpiSetupDismissed } from '../../db/repositories';
import type { TextSizeScale } from '../../db/schema';
import type { AppLanguage } from '../../lib/i18n';

const TOTAL_STEPS = 4;

const LANGUAGES: { value: AppLanguage; labelKey: string }[] = [
  { value: 'en', labelKey: 'more.languageEn' },
  { value: 'hi', labelKey: 'more.languageHi' },
];

const TEXT_SIZES: { value: TextSizeScale; labelKey: string }[] = [
  { value: '100', labelKey: 'more.textSize100' },
  { value: '125', labelKey: 'more.textSize125' },
  { value: '150', labelKey: 'more.textSize150' },
];

export function OnboardingFlow() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { language, textSize, updateLanguage, updateTextSize } = useAppSettings();
  const [step, setStep] = useState(1);

  async function finish(openUpiGuide: boolean) {
    await setOnboardingDone(true);
    if (openUpiGuide) {
      await setUpiSetupDismissed(true);
      navigate('/guide/upi');
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col justify-between bg-canvas px-5 py-6 text-ink">
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-caption font-medium text-muted">
            {t('onboarding.stepLabel', { current: step, total: TOTAL_STEPS })}
          </span>
          <button
            type="button"
            onClick={() => void finish(false)}
            className="min-h-[48px] px-2 text-label font-medium text-muted underline underline-offset-4"
          >
            {t('onboarding.skip')}
          </button>
        </div>

        <ProgressBar
          value={(step / TOTAL_STEPS) * 100}
          tone="ink"
          label={t('onboarding.stepLabel', { current: step, total: TOTAL_STEPS })}
        />

        {step === 1 && (
          <section className="animate-page-enter space-y-5 pt-2">
            <div className="flex h-16 w-16 items-center justify-center rounded-pill bg-lime text-on-accent">
              <Globe className="h-8 w-8" aria-hidden="true" />
            </div>
            <h1 className="text-title font-semibold text-ink">{t('onboarding.welcomeTitle')}</h1>
            <p className="text-body text-muted">{t('onboarding.welcomeBody')}</p>
            <div className="grid grid-cols-1 gap-3">
              {LANGUAGES.map((item) => {
                const active = language === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => void updateLanguage(item.value)}
                    className={`pressable min-h-[56px] rounded-pill border-2 px-5 text-left text-heading font-medium ${
                      active ? 'border-on-accent bg-lime text-on-accent' : 'border-transparent bg-surface text-ink'
                    }`}
                  >
                    {t(item.labelKey)}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {step === 2 && (
          <section className="animate-page-enter space-y-5 pt-2">
            <div className="flex h-16 w-16 items-center justify-center rounded-pill bg-lime text-on-accent">
              <Type className="h-8 w-8" aria-hidden="true" />
            </div>
            <h1 className="text-title font-semibold text-ink">{t('onboarding.textSizeTitle')}</h1>
            <div className="rounded-card bg-surface p-4 text-body font-medium text-ink">
              {t('onboarding.textSizePreview')}
            </div>
            <div className="grid grid-cols-1 gap-3">
              {TEXT_SIZES.map((item) => {
                const active = textSize === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={active}
                    onClick={() => void updateTextSize(item.value)}
                    className={`pressable min-h-[56px] rounded-pill border-2 px-5 text-left text-label font-medium ${
                      active ? 'border-on-accent bg-lime text-on-accent' : 'border-transparent bg-surface text-ink'
                    }`}
                  >
                    {t(item.labelKey)}
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {step === 3 && (
          <section className="animate-page-enter space-y-5 pt-2">
            <div className="flex h-16 w-16 items-center justify-center rounded-pill bg-lime text-on-accent">
              <BookOpenText className="h-8 w-8" aria-hidden="true" />
            </div>
            <h1 className="text-title font-semibold text-ink">{t('onboarding.tourTitle')}</h1>
            <div className="rounded-card bg-ink-fill p-6 text-white">
              <p className="text-body leading-relaxed">{t('onboarding.tourBody')}</p>
            </div>
          </section>
        )}

        {step === 4 && (
          <section className="animate-page-enter space-y-5 pt-2">
            <div className="flex h-16 w-16 items-center justify-center rounded-pill bg-lime text-on-accent">
              <Smartphone className="h-8 w-8" aria-hidden="true" />
            </div>
            <h1 className="text-title font-semibold text-ink">{t('onboarding.upiTitle')}</h1>
            <p className="text-body text-muted">{t('onboarding.upiBody')}</p>
          </section>
        )}
      </div>

      <div className="space-y-3 pt-6">
        {step < TOTAL_STEPS ? (
          <div className="grid grid-cols-2 gap-3">
            <Button
              variant="surface"
              disabled={step === 1}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
            >
              {t('actions.back')}
            </Button>
            <Button variant="lime" onClick={() => setStep((s) => Math.min(TOTAL_STEPS, s + 1))}>
              {t('guide.next')}
            </Button>
          </div>
        ) : (
          <div className="space-y-2.5">
            <Button variant="lime" onClick={() => void finish(true)}>
              {t('home.upiSetupNow')}
            </Button>
            <Button variant="ink" onClick={() => void finish(false)}>
              {t('onboarding.startUsing')}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
