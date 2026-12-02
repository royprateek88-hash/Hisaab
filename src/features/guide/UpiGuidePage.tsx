import { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  RotateCcw,
  Share2,
  Smartphone,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAppFeedback } from '../../app/appFeedbackContext';
import { Button } from '../../components/Button';
import { ProgressBar } from '../../components/ProgressBar';
import { IPHONE_SHORTCUTS } from '../../config/shortcuts';
import { formatINR } from '../../lib/money';
import { navigateBackOrFallback } from '../../lib/navigation';
import { detectPlatform } from '../../lib/platform';
import { parseBankMessage } from '../../lib/sms-parser';

interface GuideStep {
  title: string;
  body: string;
}

const SAMPLE_BANK_MSG =
  'A/c X1234 debited for Rs.450.00 on 02-12-2026 trf to SHARMA KIRANA Ref No 634512349876 -SBI';

export function UpiGuidePage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { showSnackbar } = useAppFeedback();

  const platform = detectPlatform();
  const isIos = platform === 'ios';
  const steps = t(isIos ? 'guide.iosSteps' : 'guide.androidSteps', {
    returnObjects: true,
  }) as GuideStep[];

  const [stepIndex, setStepIndex] = useState(0);
  const [testInput, setTestInput] = useState('');
  const [testResultPaise, setTestResultPaise] = useState<number | null>(null);
  const [testError, setTestError] = useState(false);

  const totalSteps = steps.length;
  const currentStep = steps[stepIndex] ?? steps[0];
  const progressPercent = totalSteps > 0 ? ((stepIndex + 1) / totalSteps) * 100 : 100;

  function handleRunTest(value: string) {
    setTestInput(value);
    const parsed = parseBankMessage(value);
    if (parsed && parsed.direction === 'debit') {
      setTestResultPaise(parsed.amountPaise);
      setTestError(false);
    } else {
      setTestResultPaise(null);
      setTestError(value.trim().length > 0);
    }
  }

  async function handleAskHelp() {
    const shareData = {
      title: t('guide.title'),
      text: t('guide.helpShareText'),
      url: window.location.href,
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
        return;
      }
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(`${shareData.text} ${shareData.url}`);
        showSnackbar({ message: t('guide.helpCopied') });
      }
    } catch {
      // User cancelled share sheet
    }
  }

  return (
    <div className="animate-page-enter space-y-6 pb-8">
      <header className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigateBackOrFallback(navigate, '/more')}
          className="pressable inline-flex min-h-[48px] items-center gap-2 rounded-pill bg-surface px-4 text-label font-medium text-ink"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          <span>{t('actions.back')}</span>
        </button>
        <h1 className="text-title font-semibold text-ink">{t('guide.title')}</h1>
      </header>

      <section className="space-y-4 rounded-card bg-surface p-5">
        <div className="flex items-center justify-between gap-2 text-caption font-medium text-muted">
          <span>{t('guide.stepProgress', { current: stepIndex + 1, total: totalSteps })}</span>
          <button
            type="button"
            onClick={() => setStepIndex(0)}
            className="inline-flex min-h-[40px] items-center gap-1 text-ink underline underline-offset-4"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{t('guide.showAgain')}</span>
          </button>
        </div>

        <ProgressBar
          value={progressPercent}
          tone="ink"
          label={t('guide.stepProgress', { current: stepIndex + 1, total: totalSteps })}
        />

        {currentStep && (
          <div className="space-y-4 rounded-tile bg-canvas p-5">
            <div className="flex h-28 items-center justify-center rounded-input bg-lime text-on-accent">
              <div className="flex items-center gap-3 px-4 text-center">
                <Smartphone className="h-9 w-9 shrink-0" aria-hidden="true" />
                <span className="text-heading font-semibold">{currentStep.title}</span>
              </div>
            </div>
            <p className="text-body text-ink">{currentStep.body}</p>

            {isIos && stepIndex === 3 && (
              <div className="space-y-2 pt-1">
                <a
                  href={IPHONE_SHORTCUTS.messagesAutomationUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="pressable flex min-h-[48px] w-full items-center justify-center gap-2 rounded-pill bg-ink-fill px-4 py-2 text-label font-medium text-white"
                >
                  <span>{t('guide.installShortcutAuto')}</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
                <a
                  href={IPHONE_SHORTCUTS.shareMenuUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="pressable flex min-h-[48px] w-full items-center justify-center gap-2 rounded-pill bg-surface px-4 py-2 text-label font-medium text-ink"
                >
                  <span>{t('guide.installShortcutShare')}</span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>
              </div>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          <Button
            variant="surface"
            disabled={stepIndex === 0}
            onClick={() => setStepIndex((i) => Math.max(0, i - 1))}
          >
            {t('actions.back')}
          </Button>
          <Button
            variant="lime"
            disabled={stepIndex >= totalSteps - 1}
            onClick={() => setStepIndex((i) => Math.min(totalSteps - 1, i + 1))}
          >
            {t('guide.next')}
          </Button>
        </div>

        <p className="text-center text-caption font-medium text-ink">
          {t('guide.alwaysPasteTip')}
        </p>
      </section>

      <section className="space-y-3 rounded-card bg-surface p-5">
        <h2 className="text-heading font-semibold text-ink">{t('guide.testTitle')}</h2>
        <p className="text-body text-muted">{t('guide.testPrompt')}</p>

        <textarea
          rows={3}
          value={testInput}
          onChange={(e) => handleRunTest(e.target.value)}
          placeholder={t('upi.pastePlaceholder')}
          aria-label={t('guide.testTitle')}
          className="w-full rounded-input border border-line bg-canvas p-3 text-body text-ink"
        />

        <Button variant="surface" onClick={() => handleRunTest(SAMPLE_BANK_MSG)}>
          {t('guide.useSample')}
        </Button>

        {testResultPaise !== null && (
          <div className="flex items-center gap-2 rounded-tile bg-green p-3 text-body font-semibold text-on-accent">
            <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{t('guide.testSuccess', { amount: formatINR(testResultPaise) })}</span>
          </div>
        )}
        {testError && (
          <p className="text-caption font-medium text-danger" role="alert">
            {t('upi.notRecognized')}
          </p>
        )}
      </section>

      <section className="space-y-2.5 rounded-card bg-surface p-5">
        <h2 className="text-heading font-semibold text-ink">{t('guide.troubleTitle')}</h2>
        <ul className="list-disc space-y-1.5 pl-5 text-body text-ink">
          <li>{t('guide.troubleWords')}</li>
          <li>{t('guide.troubleNotif')}</li>
          <li>{t('guide.troubleDuplicate')}</li>
          <li>{t('guide.troubleFallback')}</li>
        </ul>
      </section>

      <Button variant="ink" onClick={() => void handleAskHelp()}>
        <Share2 className="h-5 w-5" aria-hidden="true" />
        <span>{t('guide.askHelp')}</span>
      </Button>
    </div>
  );
}
