import { formatAmountForScreenReader, formatAmountParts } from '../lib/money';

export interface AmountTextProps {
  paise: number;
  size?: 'hero' | 'amount' | 'title' | 'body';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AmountTextProps['size']>, string> = {
  hero: 'text-hero font-light tracking-tight',
  amount: 'text-amount font-normal tracking-tight',
  title: 'text-title font-semibold',
  body: 'text-body font-medium',
};

export function AmountText({ paise, size = 'amount', className = '' }: AmountTextProps) {
  const parts = formatAmountParts(paise);
  const screenReaderText = formatAmountForScreenReader(paise);

  return (
    <span
      className={`inline-flex items-start tabular-nums ${SIZE_CLASSES[size]} ${className}`}
      aria-label={screenReaderText}
    >
      <span aria-hidden="true">
        {parts.sign}
        {parts.currency}
        {parts.whole}
      </span>
      {parts.paise && (
        <span aria-hidden="true" className="ml-0.5 text-[0.5em] font-normal leading-none pt-[0.2em]">
          {parts.paise}
        </span>
      )}
    </span>
  );
}
