import { useState } from 'react';
import { HandCoins, Pencil, Wallet } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AmountText } from '../../components/AmountText';
import { Button } from '../../components/Button';
import { CategoryTile } from '../../components/CategoryTile';
import { ChangeBadge } from '../../components/ChangeBadge';
import { HeroCard } from '../../components/HeroCard';
import { InkCard } from '../../components/InkCard';
import { Keypad } from '../../components/Keypad';
import { ProgressBar } from '../../components/ProgressBar';
import { QuickTile } from '../../components/QuickTile';
import { RoundIconButton } from '../../components/RoundIconButton';
import { Sheet } from '../../components/Sheet';
import { Snackbar } from '../../components/Snackbar';
import { rupeesToPaise } from '../../lib/money';

export function ComponentsPage() {
  const { t } = useTranslation();
  const [keypadValue, setKeypadValue] = useState('420.50');
  const [selectedCategory, setSelectedCategory] = useState('cat-groceries');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [snackbarOpen, setSnackbarOpen] = useState(false);

  const previewPaise = keypadValue ? rupeesToPaise(keypadValue) : 0;

  return (
    <div className="animate-page-enter space-y-6 pb-8">
      <header className="space-y-1">
        <h1 className="text-title font-semibold text-ink">{t('demo.title')}</h1>
        <p className="text-caption text-muted">{t('demo.subtitle')}</p>
      </header>

      <HeroCard className="space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-hero font-light leading-none">68%</span>
          <ChangeBadge label={t('demo.changeBadge')} />
        </div>
        <p className="text-body font-medium">{t('demo.heroLabel')}</p>
        <ProgressBar value={68} label={t('demo.heroLabel')} />
        <p className="text-caption text-ink opacity-80">{t('demo.heroSub')}</p>
      </HeroCard>

      <div className="grid grid-cols-2 gap-3">
        <QuickTile
          tone="green"
          icon={<HandCoins className="h-6 w-6" />}
          title={t('demo.udhaarTile')}
          subtitle={t('demo.udhaarSub')}
        />
        <QuickTile
          tone="ink"
          icon={<Wallet className="h-6 w-6" />}
          title={t('demo.cashTile')}
          subtitle={t('demo.cashSub')}
        />
      </div>

      <InkCard className="flex items-center justify-between gap-4">
        <div className="space-y-1">
          <AmountText paise={45050} size="amount" className="text-white" />
          <div className="flex items-center gap-2 text-caption text-muted-dark">
            <span className="h-2.5 w-2.5 rounded-pill bg-lime" aria-hidden="true" />
            <span>{t('demo.sampleExpense')}</span>
            <span>·</span>
            <span>{t('demo.sampleDate')}</span>
          </div>
        </div>
        <RoundIconButton
          tone="on-dark"
          icon={<Pencil className="h-5 w-5" />}
          label={t('actions.edit')}
        />
      </InkCard>

      <section className="space-y-3">
        <ProgressBar value={85} tone="warning" label="85% budget" />
        <ProgressBar value={100} tone="danger" label="Over budget" />
        <div className="flex flex-wrap gap-2">
          <ChangeBadge label={t('demo.changeBadge')} tone="ink" />
          <ChangeBadge label="-8% vs last month" tone="green" />
        </div>
      </section>

      <section className="space-y-3">
        <Button variant="lime" onClick={() => setSheetOpen(true)}>
          {t('demo.openSheet')}
        </Button>
        <Button variant="ink" onClick={() => setSnackbarOpen(true)}>
          {t('demo.showSnackbar')}
        </Button>
      </section>

      <section className="space-y-3">
        <div className="grid grid-cols-3 gap-3">
          <CategoryTile
            name={t('categories.groceries')}
            icon="shopping-basket"
            selected={selectedCategory === 'cat-groceries'}
            onClick={() => setSelectedCategory('cat-groceries')}
          />
          <CategoryTile
            name={t('categories.vegetables')}
            icon="carrot"
            selected={selectedCategory === 'cat-vegetables'}
            onClick={() => setSelectedCategory('cat-vegetables')}
          />
          <CategoryTile
            name={t('categories.milk')}
            icon="milk"
            selected={selectedCategory === 'cat-milk'}
            onClick={() => setSelectedCategory('cat-milk')}
          />
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center justify-center py-2">
          <AmountText paise={previewPaise} size="hero" />
        </div>
        <Keypad value={keypadValue} onChange={setKeypadValue} />
      </section>

      <Sheet open={sheetOpen} title={t('demo.sheetTitle')} onClose={() => setSheetOpen(false)}>
        <p className="mb-6 text-body text-muted">{t('demo.sheetBody')}</p>
        <Button variant="lime" onClick={() => setSheetOpen(false)}>
          {t('actions.close')}
        </Button>
      </Sheet>

      <Snackbar
        open={snackbarOpen}
        message={t('demo.snackbarSaved')}
        onUndo={() => setSnackbarOpen(false)}
        onClose={() => setSnackbarOpen(false)}
      />
    </div>
  );
}
