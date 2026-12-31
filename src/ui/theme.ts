import { useColorScheme } from 'react-native';

import { useStore } from '../state/store';

const light = {
  dark: false,
  bg: '#F6F1E7',
  surface: '#FFFCF5',
  ink: '#1C2A33',
  muted: '#5F6B73',
  line: '#D9D0BF',
  boxLine: '#1C2A33',
  primary: '#0F5E5A',
  onPrimary: '#FFFCF5',
  accent: '#E9A23B',
  danger: '#B93A26',
  peer: '#EEE7D8',
  same: '#F8DFAE',
  selected: '#BFE0D8',
  conflict: '#F4C9C0',
};

export type Theme = typeof light;

const dark: Theme = {
  dark: true,
  bg: '#10181D',
  surface: '#18242B',
  ink: '#EDE7DA',
  muted: '#9AA7AE',
  line: '#2F3F48',
  boxLine: '#8A9AA3',
  primary: '#5CC2B5',
  onPrimary: '#0B1A19',
  accent: '#F0B454',
  danger: '#F28572',
  peer: '#213038',
  same: '#4F4124',
  selected: '#1F5750',
  conflict: '#5B2D27',
};

export function useTheme(): Theme {
  const system = useColorScheme();
  const preference = useStore((s) => s.settings.theme);
  const scheme = preference === 'system' ? system : preference;
  return scheme === 'dark' ? dark : light;
}

export const DISPLAY_FONT = 'Fraunces_600SemiBold';
