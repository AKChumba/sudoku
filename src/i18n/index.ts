import { getLocales } from 'expo-localization';
import { useCallback } from 'react';

import { useStore } from '../state/store';
import en from './en.json';
import ja from './ja.json';
import vi from './vi.json';

export type Key = keyof typeof en;
const tables = { en, ja, vi } as const;

export function useLanguage(): keyof typeof tables {
  const preference = useStore((s) => s.settings.language);
  if (preference !== 'system') return preference;
  const device = getLocales()[0]?.languageCode;
  return device === 'ja' || device === 'vi' ? device : 'en';
}

export function useT() {
  const language = useLanguage();
  return useCallback((key: Key) => tables[language][key], [language]);
}
