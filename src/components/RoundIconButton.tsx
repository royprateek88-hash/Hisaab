import type { ButtonHTMLAttributes, ReactNode } from 'react';

export interface RoundIconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  icon: ReactNode;
  label: string;
  labelMode?: 'below' | 'sr-only';
  tone?: 'ink' | 'on-dark' | 'surface';
}

export function RoundIconButton({
  icon,
  label,
  labelMode = 'below',
  tone = 'ink',
  className = '',
  type = 'button',
  ...props
}: RoundIconButtonProps) {
  const circleTone =
    tone === 'on-dark'
      ? 'border border-white bg-transparent text-white'
      : tone === 'surface'
        ? 'bg-surface text-ink'
        : 'bg-ink text-white';

  const labelTone = tone === 'on-dark' ? 'text-white' : 'text-ink';

  return (
    <button
      type={type}
      aria-label={labelMode === 'sr-only' ? label : undefined}
      className={`pressable inline-flex min-h-[48px] min-w-[48px] flex-col items-center justify-center gap-1 ${className}`}
      {...props}
    >
      <span
        className={`flex h-12 w-12 items-center justify-center rounded-pill ${circleTone}`}
        aria-hidden="true"
      >
        {icon}
      </span>
      {labelMode === 'below' && (
        <span className={`text-caption font-medium leading-tight ${labelTone}`}>{label}</span>
      )}
    </button>
  );
}
