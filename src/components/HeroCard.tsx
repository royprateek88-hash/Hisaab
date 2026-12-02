import type { ReactNode } from 'react';

export interface HeroCardProps {
  children: ReactNode;
  className?: string;
}

export function HeroCard({ children, className = '' }: HeroCardProps) {
  return (
    <section className={`rounded-card bg-lime p-6 text-on-accent ${className}`}>
      {children}
    </section>
  );
}
