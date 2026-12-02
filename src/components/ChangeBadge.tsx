export interface ChangeBadgeProps {
  label: string;
  tone?: 'ink' | 'green';
}

export function ChangeBadge({ label, tone = 'ink' }: ChangeBadgeProps) {
  const toneClass = tone === 'green' ? 'bg-green text-ink' : 'bg-ink text-white';

  return (
    <span
      className={`inline-flex items-center rounded-pill px-3 py-1 text-caption font-medium ${toneClass}`}
    >
      {label}
    </span>
  );
}
