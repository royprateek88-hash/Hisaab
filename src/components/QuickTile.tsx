import type { ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';

export interface QuickTileProps {
  tone: 'green' | 'ink';
  icon: ReactNode;
  title: string;
  subtitle: string;
  onClick?: () => void;
}

export function QuickTile({ tone, icon, title, subtitle, onClick }: QuickTileProps) {
  const isGreen = tone === 'green';
  const containerClass = isGreen ? 'bg-green text-on-accent' : 'bg-ink-fill text-white';
  const badgeClass = isGreen ? 'bg-ink-fill text-white' : 'bg-white text-on-accent';
  const subClass = isGreen ? 'text-on-accent opacity-80' : 'text-muted-dark';

  return (
    <button
      type="button"
      onClick={onClick}
      className={`pressable flex min-h-[120px] w-full flex-col justify-between rounded-tile p-4 text-left ${containerClass}`}
    >
      <div className="flex w-full items-center justify-between gap-2">
        <span aria-hidden="true">{icon}</span>
        <span
          className={`flex h-9 w-9 items-center justify-center rounded-pill ${badgeClass}`}
          aria-hidden="true"
        >
          <ArrowUpRight className="h-4 w-4" />
        </span>
      </div>
      <div className="mt-3">
        <div className="text-label font-semibold leading-snug">{title}</div>
        <div className={`text-caption leading-snug ${subClass}`}>{subtitle}</div>
      </div>
    </button>
  );
}
