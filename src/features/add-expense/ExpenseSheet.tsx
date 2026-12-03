import { useEffect, useRef, useState } from 'react';
import { Camera, ChevronDown, ChevronUp, ClipboardPaste, Mic, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ExpensePrefill } from '../../app/appFeedbackContext';
import { useAppSettings } from '../../app/appSettingsContext';
import { AmountText } from '../../components/AmountText';
import { Button } from '../../components/Button';
import { CategoryTile } from '../../components/CategoryTile';
import { Keypad } from '../../components/Keypad';
import { Sheet } from '../../components/Sheet';
import { usePhotoUrl, useVisibleCategories } from '../../db/hooks';
import {
  createExpense,
  deletePhoto,
  getLastPaymentMode,
  restoreExpense,
  savePhoto,
  softDeleteExpense,
  updateExpense,
} from '../../db/repositories';
import type { ExpenseRecord, PaymentMode } from '../../db/schema';
import { toLocalISODate } from '../../lib/dates';
import { formatINR, paiseToRupees, rupeesToPaise } from '../../lib/money';
import { compressBillPhoto, type CompressedPhoto } from '../../lib/photo';
import {
  isSpeechRecognitionSupported,
  listenForExpenseTranscript,
  SpeechInputError,
} from '../../lib/speech';
import { parseVoiceExpense } from '../../lib/voice-parser';

export interface ExpenseSheetProps {
  open: boolean;
  editingExpense: ExpenseRecord | null;
  defaultDate?: string;
  prefill?: ExpensePrefill;
  autoStartVoice?: boolean;
  onClose: () => void;
  onOpenBankMessage?: () => void;
  onFeedback: (message: string, onUndo?: () => void) => void;
}

const PAYMENT_MODES: PaymentMode[] = ['upi', 'cash', 'card', 'other'];

export function ExpenseSheet({
  open,
  editingExpense,
  defaultDate,
  prefill,
  autoStartVoice = false,
  onClose,
  onOpenBankMessage,
  onFeedback,
}: ExpenseSheetProps) {
  const { t } = useTranslation();
  const { language } = useAppSettings();
  const categories = useVisibleCategories();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [amountInput, setAmountInput] = useState('');
  const [categoryId, setCategoryId] = useState<string | undefined>(undefined);
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('upi');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(() => toLocalISODate());
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [amountError, setAmountError] = useState(false);
  const [saving, setSaving] = useState(false);

  const [existingPhotoId, setExistingPhotoId] = useState<string | undefined>(undefined);
  const [photoRemoved, setPhotoRemoved] = useState(false);
  const [pendingPhoto, setPendingPhoto] = useState<CompressedPhoto | null>(null);
  const [pendingPreviewUrl, setPendingPreviewUrl] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState(false);

  const [listening, setListening] = useState(false);
  const [voiceInterim, setVoiceInterim] = useState('');
  const [voiceHeard, setVoiceHeard] = useState<string | null>(null);
  const [voiceErrorMsg, setVoiceErrorMsg] = useState<string | null>(null);
  const [usedVoice, setUsedVoice] = useState(false);
  const voiceAbortRef = useRef<AbortController | null>(null);
  const speechSupported = isSpeechRecognitionSupported();

  const existingPhotoUrl = usePhotoUrl(photoRemoved ? undefined : existingPhotoId);
  const activePreviewUrl = pendingPreviewUrl ?? existingPhotoUrl;

  useEffect(() => {
    if (!open) {
      voiceAbortRef.current?.abort();
      voiceAbortRef.current = null;
      return;
    }
    setAmountError(false);
    setPhotoError(false);
    setSaving(false);
    setPendingPhoto(null);
    setPendingPreviewUrl(null);
    setPhotoRemoved(false);
    setListening(false);
    setVoiceInterim('');
    setVoiceHeard(null);
    setVoiceErrorMsg(null);
    setUsedVoice(false);

    if (editingExpense) {
      const rupees = paiseToRupees(editingExpense.amountPaise);
      setAmountInput(Number.isInteger(rupees) ? String(rupees) : rupees.toFixed(2));
      setCategoryId(editingExpense.categoryId);
      setPaymentMode(editingExpense.paymentMode);
      setNote(editingExpense.note ?? '');
      setDate(editingExpense.date);
      setExistingPhotoId(editingExpense.photoId);
      setDetailsOpen(
        Boolean(editingExpense.note) ||
          Boolean(editingExpense.photoId) ||
          editingExpense.date !== toLocalISODate(),
      );
      return;
    }

    if (prefill) {
      const rupees = prefill.amountPaise ? paiseToRupees(prefill.amountPaise) : 0;
      setAmountInput(rupees > 0 ? (Number.isInteger(rupees) ? String(rupees) : rupees.toFixed(2)) : '');
      setCategoryId(prefill.categoryId);
      setNote(prefill.note ?? '');
      setExistingPhotoId(undefined);
      setDate(prefill.date ?? defaultDate ?? toLocalISODate());
      setPaymentMode(prefill.paymentMode ?? 'upi');
      setDetailsOpen(Boolean(prefill.note) || Boolean(prefill.date && prefill.date !== toLocalISODate()));
      return;
    }

    setAmountInput('');
    setCategoryId(undefined);
    setNote('');
    setExistingPhotoId(undefined);
    setDate(defaultDate ?? toLocalISODate());
    setDetailsOpen(Boolean(defaultDate && defaultDate !== toLocalISODate()));
    void getLastPaymentMode().then((mode) => setPaymentMode(mode));
  }, [open, editingExpense, defaultDate, prefill]);

  useEffect(() => {
    return () => {
      if (pendingPreviewUrl) {
        URL.revokeObjectURL(pendingPreviewUrl);
      }
    };
  }, [pendingPreviewUrl]);

  const parsedPaise = amountInput ? rupeesToPaise(amountInput) : 0;

  function getCategoryName(id?: string): string {
    if (!id) return '';
    const found = categories.find((cat) => cat.id === id);
    if (!found) return '';
    return found.customName ?? (found.nameKey ? t(found.nameKey) : '');
  }

  async function handleFileSelect(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setPhotoError(false);
    try {
      const compressed = await compressBillPhoto(file);
      if (pendingPreviewUrl) URL.revokeObjectURL(pendingPreviewUrl);
      setPendingPhoto(compressed);
      setPendingPreviewUrl(URL.createObjectURL(compressed.blob));
      setPhotoRemoved(false);
    } catch {
      setPhotoError(true);
    }
  }

  function handleRemovePhoto() {
    if (pendingPreviewUrl) URL.revokeObjectURL(pendingPreviewUrl);
    setPendingPhoto(null);
    setPendingPreviewUrl(null);
    setPhotoRemoved(true);
  }

  async function handleSave(forceQuickNote = false) {
    if (parsedPaise <= 0) {
      setAmountError(true);
      return;
    }

    setSaving(true);
    try {
      let nextPhotoId: string | null | undefined = existingPhotoId;
      if (pendingPhoto) {
        const savedPhoto = await savePhoto(pendingPhoto.blob, pendingPhoto.width, pendingPhoto.height);
        if (existingPhotoId) {
          await deletePhoto(existingPhotoId);
        }
        nextPhotoId = savedPhoto.id;
      } else if (photoRemoved && existingPhotoId) {
        await deletePhoto(existingPhotoId);
        nextPhotoId = null;
      }

      const chosenCategory = forceQuickNote ? undefined : categoryId;
      if (editingExpense) {
        await updateExpense(editingExpense.id, {
          amountPaise: parsedPaise,
          categoryId: chosenCategory,
          paymentMode,
          note,
          date,
          photoId: nextPhotoId,
          needsCategory: !chosenCategory,
        });
        onFeedback(t('add.updated', { amount: formatINR(parsedPaise) }));
      } else {
        await createExpense({
          amountPaise: parsedPaise,
          categoryId: chosenCategory,
          paymentMode,
          note,
          date,
          photoId: typeof nextPhotoId === 'string' ? nextPhotoId : undefined,
          source: usedVoice ? 'voice' : 'manual',
          needsCategory: !chosenCategory,
        });
        const catName = getCategoryName(chosenCategory);
        onFeedback(
          catName
            ? t('add.savedWithCategory', { amount: formatINR(parsedPaise), category: catName })
            : t('add.savedQuickNote', { amount: formatINR(parsedPaise) }),
        );
      }
      onClose();
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!editingExpense) return;
    const id = editingExpense.id;
    const formatted = formatINR(editingExpense.amountPaise);
    await softDeleteExpense(id);
    onClose();
    onFeedback(t('add.deleted', { amount: formatted }), () => {
      void restoreExpense(id);
    });
  }

  async function handleVoiceEntry() {
    if (listening) {
      voiceAbortRef.current?.abort();
      return;
    }

    const controller = new AbortController();
    voiceAbortRef.current = controller;

    setVoiceErrorMsg(null);
    setVoiceHeard(null);
    setVoiceInterim('');
    setListening(true);

    try {
      const transcript = await listenForExpenseTranscript(language === 'hi' ? 'hi-IN' : 'en-IN', {
        onInterim: (interim) => setVoiceInterim(interim),
        signal: controller.signal,
      });
      const parsed = parseVoiceExpense(transcript);
      if (!parsed) {
        setVoiceErrorMsg(transcript.trim() ? t('add.voiceRetry') : t('add.voiceNoSpeech'));
        return;
      }
      const rupees = paiseToRupees(parsed.amountPaise);
      setAmountInput(Number.isInteger(rupees) ? String(rupees) : rupees.toFixed(2));
      if (parsed.categoryId) {
        setCategoryId(parsed.categoryId);
      }
      if (parsed.paymentMode) {
        setPaymentMode(parsed.paymentMode);
      }
      setNote(parsed.note);
      setDetailsOpen(true);
      setVoiceHeard(transcript);
      setUsedVoice(true);
      setAmountError(false);
    } catch (err) {
      if (err instanceof SpeechInputError && err.code === 'not-allowed') {
        setVoiceErrorMsg(t('add.voiceMicPermission'));
      } else if (err instanceof SpeechInputError && err.code === 'no-speech') {
        setVoiceErrorMsg(t('add.voiceNoSpeech'));
      } else {
        setVoiceErrorMsg(t('add.voiceRetry'));
      }
    } finally {
      if (voiceAbortRef.current === controller) {
        voiceAbortRef.current = null;
      }
      setVoiceInterim('');
      setListening(false);
    }
  }

  useEffect(() => {
    if (open && autoStartVoice && !editingExpense && speechSupported) {
      void handleVoiceEntry();
    }
    // Only auto-start once when the sheet opens with autoStartVoice
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, autoStartVoice, editingExpense]);

  return (
    <Sheet
      open={open}
      title={editingExpense ? t('add.editTitle') : t('add.title')}
      onClose={onClose}
    >
      <div className="space-y-5">
        {!editingExpense && (onOpenBankMessage || speechSupported) && (
          <div className={`grid gap-2 ${onOpenBankMessage && speechSupported ? 'grid-cols-2' : 'grid-cols-1'}`}>
            {onOpenBankMessage && (
              <button
                type="button"
                onClick={onOpenBankMessage}
                className="pressable flex min-h-[48px] w-full items-center justify-center gap-2 rounded-pill bg-surface px-3 text-caption font-medium text-ink"
              >
                <ClipboardPaste className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span className="truncate">{t('home.addFromBankMsg')}</span>
              </button>
            )}
            {speechSupported && (
              <button
                type="button"
                aria-pressed={listening}
                onClick={() => void handleVoiceEntry()}
                className={`pressable flex min-h-[48px] w-full items-center justify-center gap-2 rounded-pill px-3 text-caption font-medium ${
                  listening ? 'bg-lime text-on-accent' : 'bg-ink-fill text-white'
                }`}
              >
                <Mic className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{listening ? t('add.voiceTapToStop') : t('add.voiceSpeak')}</span>
              </button>
            )}
          </div>
        )}

        {listening && (
          <div role="status" className="rounded-tile bg-surface px-4 py-2.5 text-caption text-ink">
            {voiceInterim ? `“${voiceInterim}”` : t('add.voiceListening')}
          </div>
        )}
        {voiceHeard && (
          <div role="status" className="rounded-tile bg-green px-4 py-2.5 text-caption font-medium text-on-accent">
            {t('add.voiceConfirm', { text: voiceHeard })}
          </div>
        )}
        {voiceErrorMsg && (
          <p role="alert" className="text-caption font-medium text-danger">
            {voiceErrorMsg}
          </p>
        )}

        <div
          className={`flex flex-col items-center justify-center rounded-card bg-surface px-4 py-4 ${
            amountError ? 'animate-shake border-2 border-danger' : ''
          }`}
        >
          <span className="text-caption text-muted">{t('add.amountLabel')}</span>
          <AmountText paise={parsedPaise} size="hero" />
          {amountError && (
            <p className="mt-1 text-caption font-medium text-danger" role="alert">
              {t('add.enterAmountError')}
            </p>
          )}
        </div>

        <Keypad
          value={amountInput}
          onChange={(next) => {
            setAmountError(false);
            setAmountInput(next);
          }}
        />

        <section className="space-y-2">
          <h3 className="text-label font-medium text-ink">{t('add.pickCategory')}</h3>
          <div className="grid grid-cols-3 gap-2.5">
            {categories.map((cat) => {
              const label = cat.customName ?? (cat.nameKey ? t(cat.nameKey) : '');
              return (
                <CategoryTile
                  key={cat.id}
                  name={label}
                  icon={cat.icon}
                  selected={categoryId === cat.id}
                  onClick={() => setCategoryId((prev) => (prev === cat.id ? undefined : cat.id))}
                />
              );
            })}
          </div>
        </section>

        <section className="rounded-tile bg-surface p-3">
          <button
            type="button"
            onClick={() => setDetailsOpen((prev) => !prev)}
            aria-expanded={detailsOpen}
            className="flex min-h-[48px] w-full items-center justify-between px-2 text-label font-medium text-ink"
          >
            <span>{detailsOpen ? t('add.hideDetails') : t('add.moreDetails')}</span>
            {detailsOpen ? (
              <ChevronUp className="h-5 w-5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-5 w-5" aria-hidden="true" />
            )}
          </button>

          {detailsOpen && (
            <div className="mt-3 space-y-4 px-2 pb-2">
              <div className="space-y-2">
                <span className="block text-caption font-medium text-muted">
                  {t('add.paymentMode')}
                </span>
                <div className="grid grid-cols-4 gap-2">
                  {PAYMENT_MODES.map((mode) => {
                    const active = paymentMode === mode;
                    return (
                      <button
                        key={mode}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setPaymentMode(mode)}
                        className={`pressable min-h-[48px] rounded-pill border-2 px-2 text-caption font-medium ${
                          active
                            ? 'border-on-accent bg-lime text-on-accent'
                            : 'border-transparent bg-canvas text-ink'
                        }`}
                      >
                        {t(`paymentModes.${mode}`)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1">
                <label htmlFor="expense-note" className="block text-caption font-medium text-muted">
                  {t('add.note')}
                </label>
                <input
                  id="expense-note"
                  type="text"
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder={t('add.notePlaceholder')}
                  className="min-h-[48px] w-full rounded-input border border-line bg-canvas px-4 text-body text-ink"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="expense-date" className="block text-caption font-medium text-muted">
                  {t('add.date')}
                </label>
                <input
                  id="expense-date"
                  type="date"
                  value={date}
                  onChange={(event) => setDate(event.target.value)}
                  className="min-h-[48px] w-full rounded-input border border-line bg-canvas px-4 text-body text-ink"
                />
              </div>

              <div className="space-y-2">
                <span className="block text-caption font-medium text-muted">
                  {t('add.billPhoto')}
                </span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={(event) => void handleFileSelect(event)}
                  className="sr-only"
                  id="bill-photo-input"
                />
                {activePreviewUrl ? (
                  <div className="space-y-2">
                    <img
                      src={activePreviewUrl}
                      alt={t('add.billPhoto')}
                      className="h-32 w-full rounded-input object-cover"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="pressable min-h-[48px] rounded-pill bg-canvas px-4 text-caption font-medium text-ink"
                      >
                        {t('add.changePhoto')}
                      </button>
                      <button
                        type="button"
                        onClick={handleRemovePhoto}
                        className="pressable min-h-[48px] rounded-pill bg-canvas px-4 text-caption font-medium text-danger"
                      >
                        {t('add.removePhoto')}
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="pressable flex min-h-[48px] w-full items-center justify-center gap-2 rounded-pill bg-canvas px-4 text-label font-medium text-ink"
                  >
                    <Camera className="h-5 w-5" aria-hidden="true" />
                    <span>{t('add.attachPhoto')}</span>
                  </button>
                )}
                {photoError && (
                  <p className="text-caption font-medium text-danger" role="alert">
                    {t('add.photoError')}
                  </p>
                )}
              </div>
            </div>
          )}
        </section>

        <div className="space-y-2.5 pt-1">
          <Button variant="lime" disabled={saving} onClick={() => void handleSave(false)}>
            {t('actions.save')}
          </Button>

          {!categoryId && !editingExpense && (
            <Button variant="surface" disabled={saving} onClick={() => void handleSave(true)}>
              {t('add.saveQuickNote')}
            </Button>
          )}

          {editingExpense && (
            <Button
              variant="surface"
              disabled={saving}
              onClick={() => void handleDelete()}
              className="text-danger"
            >
              <Trash2 className="h-5 w-5" aria-hidden="true" />
              <span>{t('actions.delete')}</span>
            </Button>
          )}
        </div>
      </div>
    </Sheet>
  );
}
