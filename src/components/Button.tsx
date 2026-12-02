import type { ButtonHTMLAttributes, ReactNode } from 'react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'ink' | 'lime' | 'surface';
  children: ReactNode;
}

export function Button({
  variant = 'ink',
  className = '',
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  const variantClasses =
    variant === 'lime'
      ? 'bg-lime text-on-accent'
      : variant === 'surface'
        ? 'bg-surface text-ink'
        : 'bg-ink-fill text-white';

  return (
    <button
      type={type}
      className={`pressable inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-pill px-6 py-3 text-body font-medium disabled:opacity-50 ${variantClasses} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
