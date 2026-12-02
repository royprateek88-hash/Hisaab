export interface ProgressBarProps {
  value: number; // 0-100+
  tone?: 'ink' | 'green' | 'warning' | 'danger';
  label?: string;
}

export function ProgressBar({ value, tone = 'ink', label }: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, value));
  const fillClass =
    tone === 'danger'
      ? 'bg-danger'
      : tone === 'warning'
        ? 'bg-warning'
        : tone === 'green'
          ? 'bg-green'
          : 'bg-ink';

  return (
    <div
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className="bg-hatch h-5 w-full overflow-hidden rounded-pill bg-black/5"
    >
      <div
        className={`h-full rounded-pill transition-[width] duration-300 ease-out ${fillClass}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
