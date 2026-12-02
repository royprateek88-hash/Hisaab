import {
  BookOpen,
  Car,
  Carrot,
  Coffee,
  Gift,
  HeartPulse,
  Home,
  Milk,
  Receipt,
  Shirt,
  ShoppingBasket,
  Sparkles,
  Tag,
  Utensils,
} from 'lucide-react';

const ICON_MAP = {
  'shopping-basket': ShoppingBasket,
  carrot: Carrot,
  milk: Milk,
  utensils: Utensils,
  car: Car,
  receipt: Receipt,
  home: Home,
  'heart-pulse': HeartPulse,
  shirt: Shirt,
  'book-open': BookOpen,
  sparkles: Sparkles,
  gift: Gift,
  coffee: Coffee,
  tag: Tag,
} as const;

export const AVAILABLE_CATEGORY_ICONS = Object.keys(ICON_MAP);

export function CategoryIcon({ name, className = 'h-6 w-6' }: { name: string; className?: string }) {
  const IconComponent = ICON_MAP[name as keyof typeof ICON_MAP] ?? Tag;
  return <IconComponent className={className} aria-hidden="true" />;
}
