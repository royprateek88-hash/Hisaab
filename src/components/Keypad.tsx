import { Delete } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export interface KeypadProps {
  value: string;
  onChange: (nextValue: string) => void;
  maxDecimals?: number;
}

const DIGITS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0'] as const;

export function Keypad({ value, onChange, maxDecimals = 2 }: KeypadProps) {
  const { t } = useTranslation();

  function handleKey(key: string) {
    if (key === '.') {
      if (value.includes('.')) return;
      onChange(value === '' ? '0.' : `${value}.`);
      return;
    }

    const parts = value.split('.');
    if (parts[1] && parts[1].length >= maxDecimals) {
      return;
    }

    if (value === '0' && key !== '.') {
      onChange(key);
      return;
    }

    if (value.replace('.', '').length >= 9) {
      return;
    }

    onChange(`${value}${key}`);
  }

  function handleBackspace() {
    if (value.length <= 1) {
      onChange('');
      return;
    }
    onChange(value.slice(0, -1));
  }

  return (
    <div className="grid grid-cols-3 gap-3" role="group" aria-label="Amount keypad">
      {DIGITS.map((key) => (
        <button
          key={key}
          type="button"
          onClick={() => handleKey(key)}
          aria-label={key === '.' ? t('actions.decimal') : key}
          className="pressable flex min-h-[64px] items-center justify-center rounded-pill bg-surface text-[28px] font-medium text-ink"
        >
          {key}
        </button>
      ))}
      <button
        type="button"
        onClick={handleBackspace}
        aria-label={t('actions.deleteKey')}
        className="pressable flex min-h-[64px] flex-col items-center justify-center gap-0.5 rounded-pill bg-surface text-ink"
      >
        <Delete className="h-5 w-5" aria-hidden="true" />
        <span className="text-caption font-medium leading-none">{t('actions.deleteKey')}</span>
      </button>
    </div>
  );
}
