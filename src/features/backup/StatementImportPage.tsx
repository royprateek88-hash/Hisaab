import { useMemo, useRef, useState } from 'react';
import { ArrowLeft, Plus, Upload } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAppFeedback } from '../../app/appFeedbackContext';
import { AmountText } from '../../components/AmountText';
import { Button } from '../../components/Button';
import { useActiveExpenses, useVisibleCategories } from '../../db/hooks';
import { createExpense } from '../../db/repositories';
import {
  autoDetectColumns,
  findUnmatchedStatementDebits,
  parseCsvText,
  type CsvColumnMapping,
} from '../../lib/csv-import';
import { formatINR } from '../../lib/money';
import { navigateBackOrFallback } from '../../lib/navigation';

export function StatementImportPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { showSnackbar } = useAppFeedback();
  const existingExpenses = useActiveExpenses();
  const categories = useVisibleCategories();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [dataRows, setDataRows] = useState<string[][]>([]);
  const [mapping, setMapping] = useState<CsvColumnMapping>({
    dateCol: 0,
    descriptionCol: 1,
    debitCol: 2,
  });
  const [categoryId, setCategoryId] = useState('cat-other');

  async function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    const text = await file.text();
    const rows = parseCsvText(text);
    if (rows.length < 2) return;

    const headerRow = rows[0]!;
    setHeaders(headerRow);
    setDataRows(rows.slice(1));
    setMapping(autoDetectColumns(headerRow));
  }

  const unmatched = useMemo(
    () => findUnmatchedStatementDebits(dataRows, mapping, existingExpenses),
    [dataRows, mapping, existingExpenses],
  );

  async function handleOneTapAdd(item: (typeof unmatched)[number]) {
    await createExpense({
      amountPaise: item.amountPaise,
      categoryId,
      date: item.date,
      note: item.description,
      paymentMode: 'upi',
      source: 'import',
      needsCategory: false,
    });
    showSnackbar({ message: t('importCsv.addedMsg', { amount: formatINR(item.amountPaise) }) });
  }

  return (
    <div className="animate-page-enter space-y-5 pb-8">
      <header className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigateBackOrFallback(navigate, '/more')}
          className="pressable inline-flex min-h-[48px] items-center gap-2 rounded-pill bg-surface px-4 text-label font-medium text-ink"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          <span>{t('actions.back')}</span>
        </button>
        <h1 className="text-title font-semibold text-ink">{t('importCsv.title')}</h1>
      </header>

      <input
        ref={fileInputRef}
        type="file"
        accept=".csv,text/csv"
        onChange={(e) => void handleFileSelect(e)}
        className="sr-only"
        id="statement-csv-input"
      />
      <Button variant="lime" onClick={() => fileInputRef.current?.click()}>
        <Upload className="h-5 w-5" aria-hidden="true" />
        <span>{t('importCsv.uploadLabel')}</span>
      </Button>

      {headers.length > 0 && (
        <>
          <section className="space-y-3 rounded-card bg-surface p-5">
            <h2 className="text-heading font-semibold text-ink">{t('importCsv.mappingTitle')}</h2>

            <div className="space-y-1">
              <label htmlFor="map-date" className="block text-caption font-medium text-muted">
                {t('importCsv.dateCol')}
              </label>
              <select
                id="map-date"
                value={mapping.dateCol}
                onChange={(e) => setMapping((m) => ({ ...m, dateCol: Number(e.target.value) }))}
                className="min-h-[48px] w-full rounded-input bg-canvas px-3 text-body text-ink"
              >
                {headers.map((h, i) => (
                  <option key={i} value={i}>
                    {h || `Column ${i + 1}`}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="map-desc" className="block text-caption font-medium text-muted">
                {t('importCsv.descCol')}
              </label>
              <select
                id="map-desc"
                value={mapping.descriptionCol}
                onChange={(e) =>
                  setMapping((m) => ({ ...m, descriptionCol: Number(e.target.value) }))
                }
                className="min-h-[48px] w-full rounded-input bg-canvas px-3 text-body text-ink"
              >
                {headers.map((h, i) => (
                  <option key={i} value={i}>
                    {h || `Column ${i + 1}`}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="map-debit" className="block text-caption font-medium text-muted">
                {t('importCsv.debitCol')}
              </label>
              <select
                id="map-debit"
                value={mapping.debitCol}
                onChange={(e) => setMapping((m) => ({ ...m, debitCol: Number(e.target.value) }))}
                className="min-h-[48px] w-full rounded-input bg-canvas px-3 text-body text-ink"
              >
                {headers.map((h, i) => (
                  <option key={i} value={i}>
                    {h || `Column ${i + 1}`}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor="import-cat" className="block text-caption font-medium text-muted">
                {t('importCsv.pickCategory')}
              </label>
              <select
                id="import-cat"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="min-h-[48px] w-full rounded-input bg-canvas px-3 text-body text-ink"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.customName ?? (cat.nameKey ? t(cat.nameKey) : '')}
                  </option>
                ))}
              </select>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-heading font-semibold text-ink">
              {t('importCsv.unmatchedTitle', { count: unmatched.length })}
            </h2>

            {unmatched.length === 0 ? (
              <p className="rounded-card bg-surface p-5 text-body text-muted">
                {t('importCsv.allMatched')}
              </p>
            ) : (
              <ul className="space-y-2.5">
                {unmatched.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center justify-between gap-3 rounded-tile bg-surface p-4"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-body font-medium text-ink">
                        {item.description}
                      </div>
                      <div className="text-caption text-muted">{item.date}</div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <AmountText paise={item.amountPaise} size="body" className="text-ink" />
                      <button
                        type="button"
                        onClick={() => void handleOneTapAdd(item)}
                        className="pressable inline-flex min-h-[48px] items-center gap-1 rounded-pill bg-lime px-4 text-caption font-semibold text-on-accent"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span>{t('importCsv.addOneTap')}</span>
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}
