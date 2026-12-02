import { useRef, useState } from 'react';
import { ArrowLeft, Download, FileSpreadsheet, Printer, Trash2, Upload } from 'lucide-react';
import { format, startOfMonth } from 'date-fns';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useAppFeedback } from '../../app/appFeedbackContext';
import { Button } from '../../components/Button';
import { Sheet } from '../../components/Sheet';
import { useActiveExpenses, useAllCategories, useLastBackupAt } from '../../db/hooks';
import { setLastBackupAt } from '../../db/repositories';
import { db } from '../../db/schema';
import { seedDatabase } from '../../db/seed';
import {
  buildBackupPayload,
  restoreBackupPayload,
  validateBackupPayload,
  wipeDatabase,
} from '../../lib/backup';
import { toLocalISODate } from '../../lib/dates';
import { sumExpensesPaise } from '../../lib/expenses';
import {
  buildExpensesCsv,
  buildExportRows,
  exportExpensesExcel,
  filterExpensesByDateRange,
} from '../../lib/export';
import { formatINR } from '../../lib/money';
import { navigateBackOrFallback } from '../../lib/navigation';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export function BackupExportPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { showSnackbar } = useAppFeedback();
  const expenses = useActiveExpenses();
  const categories = useAllCategories();
  const lastBackupAt = useLastBackupAt();

  const restoreInputRef = useRef<HTMLInputElement | null>(null);
  const todayIso = toLocalISODate();
  const [fromDate, setFromDate] = useState(() => format(startOfMonth(new Date()), 'yyyy-MM-dd'));
  const [toDate, setToDate] = useState(() => todayIso);
  const [restoreError, setRestoreError] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const rangeExpenses = filterExpensesByDateRange(expenses, fromDate, toDate);
  const rangeTotalPaise = sumExpensesPaise(rangeExpenses);
  const exportRows = buildExportRows(rangeExpenses, categories, (cat) =>
    cat ? (cat.customName ?? (cat.nameKey ? t(cat.nameKey) : t('categories.other'))) : t('home.uncategorized'),
  );

  async function handleDownloadBackup() {
    const payload = await buildBackupPayload();
    const nowIso = new Date().toISOString();
    await setLastBackupAt(nowIso);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    triggerDownload(blob, `hisaab-backup-${todayIso}.json`);
    showSnackbar({ message: t('backup.backupSaved') });
  }

  async function handleRestoreFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setRestoreError(false);
    try {
      const text = await file.text();
      const parsed = validateBackupPayload(JSON.parse(text));
      await restoreBackupPayload(parsed);
      showSnackbar({ message: t('backup.restoreSuccess') });
    } catch {
      setRestoreError(true);
    }
  }

  function handleDownloadCsv() {
    if (exportRows.length === 0) {
      showSnackbar({ message: t('backup.noExportRows') });
      return;
    }
    const csv = buildExpensesCsv(exportRows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    triggerDownload(blob, `hisaab-expenses-${fromDate}-to-${toDate}.csv`);
  }

  async function handleDownloadExcel() {
    if (exportRows.length === 0) {
      showSnackbar({ message: t('backup.noExportRows') });
      return;
    }
    await exportExpensesExcel(exportRows, `hisaab-expenses-${fromDate}-to-${toDate}.xlsx`);
  }

  function handlePrintPdf() {
    if (exportRows.length === 0) {
      showSnackbar({ message: t('backup.noExportRows') });
      return;
    }
    window.print();
  }

  async function handleDeleteAll() {
    await wipeDatabase(db);
    await seedDatabase(db);
    setDeleteDialogOpen(false);
    showSnackbar({ message: t('backup.deletedAll') });
  }

  return (
    <div className="animate-page-enter space-y-6 pb-8">
      <header className="flex items-center gap-3 print:hidden">
        <button
          type="button"
          onClick={() => navigateBackOrFallback(navigate, '/more')}
          className="pressable inline-flex min-h-[48px] items-center gap-2 rounded-pill bg-surface px-4 text-label font-medium text-ink"
        >
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          <span>{t('actions.back')}</span>
        </button>
        <h1 className="text-title font-semibold text-ink">{t('backup.title')}</h1>
      </header>

      <section className="space-y-3 rounded-card bg-surface p-5 print:hidden">
        <h2 className="text-heading font-semibold text-ink">{t('backup.jsonSection')}</h2>
        <p className="text-caption text-muted">
          {lastBackupAt
            ? t('backup.lastBackup', { date: lastBackupAt.slice(0, 10) })
            : t('backup.neverBackedUp')}
        </p>

        <Button variant="lime" onClick={() => void handleDownloadBackup()}>
          <Download className="h-5 w-5" aria-hidden="true" />
          <span>{t('backup.downloadJson')}</span>
        </Button>

        <input
          ref={restoreInputRef}
          type="file"
          accept="application/json,.json"
          onChange={(e) => void handleRestoreFile(e)}
          className="sr-only"
          id="restore-json-input"
        />
        <Button variant="surface" className="bg-canvas" onClick={() => restoreInputRef.current?.click()}>
          <Upload className="h-5 w-5" aria-hidden="true" />
          <span>{t('backup.restoreJson')}</span>
        </Button>

        {restoreError && (
          <p role="alert" className="text-caption font-medium text-danger">
            {t('backup.restoreError')}
          </p>
        )}
      </section>

      <section className="space-y-4 rounded-card bg-surface p-5 print:hidden">
        <h2 className="text-heading font-semibold text-ink">{t('backup.exportSection')}</h2>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1">
            <label htmlFor="export-from" className="block text-caption font-medium text-muted">
              {t('backup.fromDate')}
            </label>
            <input
              id="export-from"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="min-h-[48px] w-full rounded-input border border-line bg-canvas px-3 text-body text-ink"
            />
          </div>
          <div className="space-y-1">
            <label htmlFor="export-to" className="block text-caption font-medium text-muted">
              {t('backup.toDate')}
            </label>
            <input
              id="export-to"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="min-h-[48px] w-full rounded-input border border-line bg-canvas px-3 text-body text-ink"
            />
          </div>
        </div>

        <div className="space-y-2.5">
          <Button variant="ink" onClick={handleDownloadCsv}>
            <Download className="h-5 w-5" aria-hidden="true" />
            <span>{t('backup.downloadCsv')}</span>
          </Button>
          <Button variant="surface" className="bg-canvas" onClick={() => void handleDownloadExcel()}>
            <FileSpreadsheet className="h-5 w-5" aria-hidden="true" />
            <span>{t('backup.downloadExcel')}</span>
          </Button>
          <Button variant="surface" className="bg-canvas" onClick={handlePrintPdf}>
            <Printer className="h-5 w-5" aria-hidden="true" />
            <span>{t('backup.printPdf')}</span>
          </Button>
        </div>
      </section>

      <section className="space-y-3 rounded-card bg-surface p-5 print:hidden">
        <h2 className="text-heading font-semibold text-danger">{t('backup.dangerZone')}</h2>
        <Button
          variant="surface"
          className="bg-canvas text-danger"
          onClick={() => setDeleteDialogOpen(true)}
        >
          <Trash2 className="h-5 w-5" aria-hidden="true" />
          <span>{t('backup.deleteAllButton')}</span>
        </Button>
      </section>

      {/* Clean Print / PDF View */}
      <section className="hidden space-y-4 print:block print:text-black">
        <h1 className="text-title font-bold text-ink print:text-black">
          {t('appName')} ({fromDate} – {toDate})
        </h1>
        <table className="w-full border-collapse text-left text-caption">
          <thead>
            <tr className="border-b-2 border-ink print:border-black">
              <th className="py-2 pr-3">{t('add.date')}</th>
              <th className="py-2 pr-3">{t('add.pickCategory')}</th>
              <th className="py-2 pr-3">{t('add.note')}</th>
              <th className="py-2 pr-3">{t('add.paymentMode')}</th>
              <th className="py-2 text-right">{t('add.amountLabel')}</th>
            </tr>
          </thead>
          <tbody>
            {exportRows.map((row, idx) => (
              <tr key={idx} className="border-b border-black/15">
                <td className="py-1.5 pr-3">{row.Date}</td>
                <td className="py-1.5 pr-3">{row.Category}</td>
                <td className="py-1.5 pr-3">{row.Note}</td>
                <td className="py-1.5 pr-3">{row.PaymentMode}</td>
                <td className="py-1.5 text-right">{row.AmountINR}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t-2 border-ink font-semibold">
              <td colSpan={4} className="py-2">
                {t('insights.totalSpent')}
              </td>
              <td className="py-2 text-right">{formatINR(rangeTotalPaise)}</td>
            </tr>
          </tfoot>
        </table>
        <footer className="pt-4 text-center text-caption text-muted">
          {t('backup.printFooter')}
        </footer>
      </section>

      <Sheet
        open={deleteDialogOpen}
        title={t('backup.deleteConfirmTitle')}
        onClose={() => setDeleteDialogOpen(false)}
      >
        <div className="space-y-4">
          <p className="text-body text-ink">{t('backup.deleteConfirmBody')}</p>
          <Button
            variant="surface"
            className="bg-danger text-white"
            onClick={() => void handleDeleteAll()}
          >
            {t('backup.deleteConfirmYes')}
          </Button>
          <Button variant="surface" onClick={() => setDeleteDialogOpen(false)}>
            {t('backup.cancel')}
          </Button>
        </div>
      </Sheet>
    </div>
  );
}
