import { createContext, useContext } from 'react';
import type { TextSizeScale, ThemePreference } from '../db/schema';
import type { AppLanguage } from '../lib/i18n';

export interface AppSettingsContextValue {
  language: AppLanguage;
  textSize: TextSizeScale;
  theme: ThemePreference;
  ready: boolean;
  updateLanguage: (lang: AppLanguage) => Promise<void>;
  updateTextSize: (scale: TextSizeScale) => Promise<void>;
  updateTheme: (theme: ThemePreference) => Promise<void>;
}

export const AppSettingsContext = createContext<AppSettingsContextValue | null>(null);

export function useAppSettings(): AppSettingsContextValue {
  const ctx = useContext(AppSettingsContext);
  if (!ctx) {
    throw new Error('useAppSettings must be used inside Providers');
  }
  return ctx;
}
