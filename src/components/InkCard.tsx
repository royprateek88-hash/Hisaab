import type { ReactNode } from 'react';

export interface InkCardProps {
  children: ReactNode;
  className?: string;
}

export function InkCard({ children, className = '' }: InkCardProps) {
  return (
    <section className={`rounded-card bg-ink-fill p-5 text-white ${className}`}>
      {children}
    </section>
  );
}
