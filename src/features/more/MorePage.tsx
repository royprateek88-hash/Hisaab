import {
  ChevronRight,
  Download,
  FileUp,
  Gauge,
  HandCoins,
  Repeat,
  Shapes,
  Smartphone,
  Wallet,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { useAppSettings } from '../../app/appSettingsContext';
import { useActiveExpenses, useCashMovements } from '../../db/hooks';
import { setOnboardingDone } from '../../db/repositories';
import type { TextSizeScale, ThemePreference } from '../../db/schema';
import { calculateCashInHandPaise } from '../../lib/cash';
import type { AppLanguage } from '../../lib/i18n';
import { formatINR } from '../../lib/money';

const TEXT_SIZES: { value: TextSizeScale; labelKey: string }[] = [
  { value: '100', labelKey: 'more.textSize100' },
  { value: '125', labelKey: 'more.textSize125' },
  { value: '150', labelKey: 'more.textSize150' },
];

const LANGUAGES: { value: AppLanguage; labelKey: string }[] = [
  { value: 'en', labelKey: 'more.languageEn' },
  { value: 'hi', labelKey: 'more.languageHi' },
];

const THEMES: { value: ThemePreference; labelKey: string }[] = [
  { value: 'light', labelKey: 'more.themeLight' },
  { value: 'dark', labelKey: 'more.themeDark' },
  { value: 'system', labelKey: 'more.themeSystem' },
];

export function MorePage() {
  const { t } = useTranslation();
  const { language, textSize, theme, updateLanguage, updateTextSize, updateTheme } = useAppSettings();
  const cashMovements = useCashMovements();
  const expenses = useActiveExpenses();
  const cashBalancePaise = calculateCashInHandPaise(cashMovements, expenses);

  return (
    <div className="animate-page-enter space-y-6">
      <h1 className="text-title font-semibold text-ink">{t('more.title')}</h1>

      <section className="space-y-3 rounded-card bg-surface p-5">
        <h2 className="text-heading font-semibold text-ink">{t('more.manageSection')}</h2>

        <Link
          to="/categories"
          className="pressable flex min-h-[56px] items-center justify-between gap-3 rounded-tile bg-canvas px-4 py-3 text-ink"
        >
          <div className="flex items-center gap-3">
            <Shapes className="h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <div className="text-body font-medium">{t('more.categoriesLink')}</div>
              <div className="text-caption text-muted">{t('more.categoriesDesc')}</div>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
        </Link>

        <Link
          to="/cash"
          className="pressable flex min-h-[56px] items-center justify-between gap-3 rounded-tile bg-canvas px-4 py-3 text-ink"
        >
          <div className="flex items-center gap-3">
            <Wallet className="h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <div className="text-body font-medium">{t('more.cashLink')}</div>
              <div className="text-caption text-muted">{formatINR(cashBalancePaise)}</div>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
        </Link>

        <Link
          to="/recurring"
          className="pressable flex min-h-[56px] items-center justify-between gap-3 rounded-tile bg-canvas px-4 py-3 text-ink"
        >
          <div className="flex items-center gap-3">
            <Repeat className="h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <div className="text-body font-medium">{t('more.recurringLink')}</div>
              <div className="text-caption text-muted">{t('more.recurringDesc')}</div>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
        </Link>

        <Link
          to="/budgets"
          className="pressable flex min-h-[56px] items-center justify-between gap-3 rounded-tile bg-canvas px-4 py-3 text-ink"
        >
          <div className="flex items-center gap-3">
            <Gauge className="h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <div className="text-body font-medium">{t('more.budgetsLink')}</div>
              <div className="text-caption text-muted">{t('more.budgetsDesc')}</div>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
        </Link>

        <Link
          to="/udhaar"
          className="pressable flex min-h-[56px] items-center justify-between gap-3 rounded-tile bg-canvas px-4 py-3 text-ink"
        >
          <div className="flex items-center gap-3">
            <HandCoins className="h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <div className="text-body font-medium">{t('more.udhaarLink')}</div>
              <div className="text-caption text-muted">{t('more.udhaarDesc')}</div>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
        </Link>

        <Link
          to="/guide/upi"
          className="pressable flex min-h-[56px] items-center justify-between gap-3 rounded-tile bg-canvas px-4 py-3 text-ink"
        >
          <div className="flex items-center gap-3">
            <Smartphone className="h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <div className="text-body font-medium">{t('more.upiGuideLink')}</div>
              <div className="text-caption text-muted">{t('more.upiGuideDesc')}</div>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
        </Link>

        <Link
          to="/backup"
          className="pressable flex min-h-[56px] items-center justify-between gap-3 rounded-tile bg-canvas px-4 py-3 text-ink"
        >
          <div className="flex items-center gap-3">
            <Download className="h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <div className="text-body font-medium">{t('more.backupLink')}</div>
              <div className="text-caption text-muted">{t('more.backupDesc')}</div>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
        </Link>

        <Link
          to="/import"
          className="pressable flex min-h-[56px] items-center justify-between gap-3 rounded-tile bg-canvas px-4 py-3 text-ink"
        >
          <div className="flex items-center gap-3">
            <FileUp className="h-5 w-5 shrink-0" aria-hidden="true" />
            <div>
              <div className="text-body font-medium">{t('more.importLink')}</div>
              <div className="text-caption text-muted">{t('more.importDesc')}</div>
            </div>
          </div>
          <ChevronRight className="h-5 w-5 shrink-0 text-muted" aria-hidden="true" />
        </Link>
      </section>

      <section className="space-y-4 rounded-card bg-surface p-5">
        <h2 className="text-heading font-semibold text-ink">{t('more.preferences')}</h2>

        <div className="space-y-2">
          <p className="text-label font-medium text-ink">{t('more.language')}</p>
          <div className="grid grid-cols-2 gap-2">
            {LANGUAGES.map((item) => {
              const active = language === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => void updateLanguage(item.value)}
                  className={`pressable min-h-[48px] rounded-pill border-2 px-4 py-2 text-label font-medium ${
                    active ? 'border-on-accent bg-lime text-on-accent' : 'border-transparent bg-canvas text-ink'
                  }`}
                >
                  {t(item.labelKey)}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-label font-medium text-ink">{t('more.textSize')}</p>
          <div className="grid grid-cols-1 gap-2">
            {TEXT_SIZES.map((item) => {
              const active = textSize === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => void updateTextSize(item.value)}
                  className={`pressable min-h-[48px] rounded-pill border-2 px-4 py-2 text-left text-label font-medium ${
                    active ? 'border-on-accent bg-lime text-on-accent' : 'border-transparent bg-canvas text-ink'
                  }`}
                >
                  {t(item.labelKey)}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2">
          <p className="text-label font-medium text-ink">{t('more.theme')}</p>
          <div className="grid grid-cols-3 gap-2">
            {THEMES.map((item) => {
              const active = theme === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => void updateTheme(item.value)}
                  className={`pressable min-h-[48px] rounded-pill border-2 px-3 py-2 text-center text-caption font-medium ${
                    active ? 'border-on-accent bg-lime text-on-accent' : 'border-transparent bg-canvas text-ink'
                  }`}
                >
                  {t(item.labelKey)}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="space-y-2 rounded-card bg-surface p-5">
        <h2 className="text-heading font-semibold text-ink">{t('more.aboutTitle')}</h2>
        <p className="text-body text-ink">{t('more.aboutDescription')}</p>
        <p className="text-caption text-muted">{t('about.madeBy')}</p>
        <button
          type="button"
          onClick={() => void setOnboardingDone(false)}
          className="min-h-[48px] pt-1 text-left text-label font-medium text-ink underline underline-offset-4"
        >
          {t('more.welcomeGuide')}
        </button>
      </section>

      {import.meta.env.DEV && (
        <Link
          to="/dev/components"
          className="pressable flex min-h-[48px] items-center justify-center rounded-pill bg-ink px-5 py-3 text-label font-medium text-white"
        >
          {t('more.devComponents')}
        </Link>
      )}

      <footer className="pt-2 text-center text-caption text-muted">
        <p>{t('about.madeBy')}</p>
        <p>{t('about.version', { version: '1.0.0' })}</p>
      </footer>
    </div>
  );
}
