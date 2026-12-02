import { Check } from 'lucide-react';
import { CategoryIcon } from './CategoryIcon';

export interface CategoryTileProps {
  name: string;
  icon: string;
  selected?: boolean;
  onClick?: () => void;
}

export function CategoryTile({ name, icon, selected = false, onClick }: CategoryTileProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`pressable relative flex min-h-[88px] w-full flex-col items-center justify-center gap-2 rounded-tile border-2 p-3 text-center ${
        selected
          ? 'border-on-accent bg-lime text-on-accent'
          : 'border-transparent bg-surface text-ink'
      }`}
    >
      {selected && (
        <span
          className="animate-check-pop absolute right-2 top-2 flex h-5 w-5 items-center justify-center rounded-pill bg-ink-fill text-white"
          aria-hidden="true"
        >
          <Check className="h-3.5 w-3.5" />
        </span>
      )}
      <CategoryIcon name={icon} className="h-6 w-6" />
      <span className="line-clamp-2 text-caption font-medium leading-tight">{name}</span>
    </button>
  );
}
