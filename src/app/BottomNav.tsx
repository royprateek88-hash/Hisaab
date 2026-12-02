import { BarChart3, BookOpenText, Home, MoreHorizontal } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { NavLink } from 'react-router-dom';

const NAV_ITEMS = [
  { to: '/', labelKey: 'nav.home', icon: Home, end: true },
  { to: '/diary', labelKey: 'nav.diary', icon: BookOpenText, end: false },
  { to: '/insights', labelKey: 'nav.insights', icon: BarChart3, end: false },
  { to: '/more', labelKey: 'nav.more', icon: MoreHorizontal, end: false },
] as const;

export function BottomNav() {
  const { t } = useTranslation();

  return (
    <nav
      aria-label="Primary"
      className="fixed inset-x-3 z-40 mx-auto max-w-[440px] rounded-pill bg-ink-fill p-1.5 shadow-float print:hidden"
      style={{ bottom: 'max(12px, env(safe-area-inset-bottom))' }}
    >
      <ul className="grid grid-cols-4 gap-1">
        {NAV_ITEMS.map(({ to, labelKey, icon: Icon, end }) => (
          <li key={to} className="min-w-0">
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                `pressable flex min-h-[52px] w-full min-w-0 flex-col items-center justify-center gap-0.5 rounded-pill px-1.5 py-1.5 text-caption font-medium transition-colors duration-200 ${
                  isActive ? 'bg-lime text-on-accent' : 'text-white opacity-85 hover:opacity-100'
                }`
              }
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="max-w-full truncate leading-none">{t(labelKey)}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
