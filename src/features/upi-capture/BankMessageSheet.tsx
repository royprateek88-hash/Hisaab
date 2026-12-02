import { useEffect, useState } from 'react';
import { ClipboardPaste } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Button } from '../../components/Button';
import { Sheet } from '../../components/Sheet';
import { computeMessageFingerprint } from '../../lib/fingerprint';
import { parseBankMessage } from '../../lib/sms-parser';
import type { UpiCaptureCandidate } from './UpiConfirmSheet';

export interface BankMessageSheetProps {
  open: boolean;
  onClose: () => void;
  onParsed: (candidate: UpiCaptureCandidate) => void;
}

export function BankMessageSheet({ open, onClose, onParsed }: BankMessageSheetProps) {
  const { t } = useTranslation();
  const [text, setText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setText('');
    setErrorMsg(null);
  }, [open]);

  function tryParseText(raw: string): boolean {
    const parsed = parseBankMessage(raw);
    if (!parsed) {
      setErrorMsg(t('upi.notRecognized'));
      return false;
    }
    if (parsed.direction === 'credit') {
      setErrorMsg(t('upi.creditNotice'));
      return false;
    }
    const fingerprint = computeMessageFingerprint(parsed, raw);
    onClose();
    onParsed({ parsed, fingerprint, source: 'paste' });
    return true;
  }

  async function handleReadClipboard() {
    setErrorMsg(null);
    try {
      if (navigator.clipboard?.readText) {
        const clip = await navigator.clipboard.readText();
        if (clip.trim()) {
          setText(clip);
          tryParseText(clip);
          return;
        }
      }
      setErrorMsg(t('upi.notRecognized'));
    } catch {
      setErrorMsg(t('upi.notRecognized'));
    }
  }

  return (
    <Sheet open={open} title={t('upi.pasteTitle')} onClose={onClose}>
      <div className="space-y-4">
        <Button variant="lime" onClick={() => void handleReadClipboard()}>
          <ClipboardPaste className="h-5 w-5" aria-hidden="true" />
          <span>{t('home.addFromBankMsg')}</span>
        </Button>
        <p className="text-caption text-muted">{t('upi.clipboardHint')}</p>

        <div className="space-y-1.5 pt-2">
          <label htmlFor="bank-msg-input" className="block text-label font-medium text-ink">
            {t('upi.pasteLabel')}
          </label>
          <textarea
            id="bank-msg-input"
            rows={4}
            value={text}
            onChange={(e) => {
              setErrorMsg(null);
              setText(e.target.value);
            }}
            placeholder={t('upi.pastePlaceholder')}
            className="w-full rounded-input border border-black/15 bg-white p-3 text-body text-ink"
          />
        </div>

        {errorMsg && (
          <p className="text-caption font-medium text-danger" role="alert">
            {errorMsg}
          </p>
        )}

        <Button variant="ink" onClick={() => tryParseText(text)}>
          {t('upi.readMessage')}
        </Button>
      </div>
    </Sheet>
  );
}
