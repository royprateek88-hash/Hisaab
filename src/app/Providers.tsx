import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import {
  getLanguageSetting,
  getTextSizeSetting,
  getThemeSetting,
  runRecurringCatchup,
  setLanguageSetting,
  setTextSizeSetting,
  setThemeSetting,
} from '../db/repositories';
import { db, type TextSizeScale, type ThemePreference } from '../db/schema';
import { seedDatabase } from '../db/seed';
import { toLocalISODate } from '../lib/dates';
import type { AppLanguage } from '../lib/i18n';
import { AppSettingsContext } from './appSettingsContext';

const SCALE_FACTOR: Record<TextSizeScale, string> = {
  '100': '1',
  '125': '1.25',
  '150': '1.5',
};

function resolveTheme(pref: ThemePreference): 'light' | 'dark' {
  if (pref === 'dark') return 'dark';
  if (pref === 'light') return 'light';
  if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
    return 'dark';
  }
  return 'light';
}

export function Providers({ children }: { children: ReactNode }) {
  const { i18n } = useTranslation();
  const [language, setLanguage] = useState<AppLanguage>('en');
  const [textSize, setTextSize] = useState<TextSizeScale>('100');
  const [theme, setTheme] = useState<ThemePreference>('light');
  const [ready, setReady] = useState(false);

  const applyScale = useCallback((scale: TextSizeScale) => {
    document.documentElement.style.setProperty('--text-scale', SCALE_FACTOR[scale]);
  }, []);

  const applyTheme = useCallback((pref: ThemePreference) => {
    const resolved = resolveTheme(pref);
    document.documentElement.setAttribute('data-theme', resolved);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', resolved === 'dark' ? '#121212' : '#FFFFFF');
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      await seedDatabase(db);
      await runRecurringCatchup(toLocalISODate(), db);
      if (typeof navigator !== 'undefined' && navigator.storage?.persist) {
        void navigator.storage.persist().catch(() => undefined);
      }
      const [savedLang, savedScale, savedTheme] = await Promise.all([
        getLanguageSetting(),
        getTextSizeSetting(),
        getThemeSetting(),
      ]);
      if (!active) return;
      setLanguage(savedLang);
      setTextSize(savedScale);
      setTheme(savedTheme);
      await i18n.changeLanguage(savedLang);
      document.documentElement.lang = savedLang;
      applyScale(savedScale);
      applyTheme(savedTheme);
      setReady(true);
    }
    void init();
    return () => {
      active = false;
    };
  }, [applyScale, applyTheme, i18n]);

  useEffect(() => {
    if (theme !== 'system' || typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => applyTheme('system');
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, [applyTheme, theme]);

  const updateLanguage = useCallback(
    async (nextLang: AppLanguage) => {
      setLanguage(nextLang);
      await i18n.changeLanguage(nextLang);
      document.documentElement.lang = nextLang;
      await setLanguageSetting(nextLang);
    },
    [i18n],
  );

  const updateTextSize = useCallback(
    async (nextScale: TextSizeScale) => {
      setTextSize(nextScale);
      applyScale(nextScale);
      await setTextSizeSetting(nextScale);
    },
    [applyScale],
  );

  const updateTheme = useCallback(
    async (nextTheme: ThemePreference) => {
      setTheme(nextTheme);
      applyTheme(nextTheme);
      await setThemeSetting(nextTheme);
    },
    [applyTheme],
  );

  return (
    <AppSettingsContext.Provider
      value={{ language, textSize, theme, ready, updateLanguage, updateTextSize, updateTheme }}
    >
      {children}
    </AppSettingsContext.Provider>
  );
}
