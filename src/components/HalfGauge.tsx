import { AmountText } from './AmountText';

export interface HalfGaugeSlice {
  id: string;
  color: string;
  amountPaise: number;
}

export interface HalfGaugeProps {
  totalPaise: number;
  label: string;
  slices: HalfGaugeSlice[];
}

export function HalfGauge({ totalPaise, label, slices }: HalfGaugeProps) {
  const radius = 84;
  const strokeWidth = 22;
  const centerX = 110;
  const centerY = 104;
  const halfCircumference = Math.PI * radius;

  let offsetAccumulator = 0;

  return (
    <div className="relative mx-auto flex w-full max-w-[260px] flex-col items-center">
      <svg
        viewBox="0 0 220 120"
        className="w-full overflow-visible"
        role="img"
        aria-label={label}
      >
        <path
          d={`M ${centerX - radius} ${centerY} A ${radius} ${radius} 0 0 1 ${centerX + radius} ${centerY}`}
          fill="none"
          stroke="var(--color-canvas)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
        />

        {totalPaise > 0 &&
          slices.map((slice) => {
            const fraction = slice.amountPaise / totalPaise;
            const segLength = fraction * halfCircumference;
            const dashArray = `${segLength} ${halfCircumference * 2}`;
            const dashOffset = -offsetAccumulator;
            offsetAccumulator += segLength;

            return (
              <path
                key={slice.id}
                d={`M ${centerX - radius} ${centerY} A ${radius} ${radius} 0 0 1 ${centerX + radius} ${centerY}`}
                fill="none"
                stroke={slice.color}
                strokeWidth={strokeWidth}
                strokeDasharray={dashArray}
                strokeDashoffset={dashOffset}
              />
            );
          })}
      </svg>

      <div className="-mt-14 flex flex-col items-center text-center">
        <AmountText paise={totalPaise} size="amount" className="text-ink" />
        <span className="text-caption text-muted">{label}</span>
      </div>
    </div>
  );
}
