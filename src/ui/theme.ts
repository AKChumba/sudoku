import { useColorScheme } from 'react-native';

import { useStore } from '../state/store';

const light = {
  dark: false,
  bg: '#FFFFFF',
  surface: '#FFFFFF',
  ink: '#2F3E52',
  muted: '#7C8899',
  line: '#E4E9F0',
  boxLine: '#2F3E52',
  primary: '#4A90E2',
  onPrimary: '#FFFFFF',
  soft: '#EEF4FC',
  accent: '#2F3E52',
  danger: '#E05252',
  peer: '#F3F5F8',
  same: '#DCEAFB',
  selected: '#C2DAF7',
  conflict: '#FAD4D4',
};

export type Theme = typeof light;

const dark: Theme = {
  dark: true,
  bg: '#141A23',
  surface: '#1D2531',
  ink: '#EDF1F7',
  muted: '#97A3B4',
  line: '#303B4B',
  boxLine: '#8B98AB',
  primary: '#6AA8F0',
  onPrimary: '#0E1520',
  soft: '#232F40',
  accent: '#EDF1F7',
  danger: '#F28585',
  peer: '#232C39',
  same: '#2C4260',
  selected: '#34578A',
  conflict: '#5C2E33',
};

export function useTheme(): Theme {
  const system = useColorScheme();
  const preference = useStore((s) => s.settings.theme);
  const scheme = preference === 'system' ? system : preference;
  return scheme === 'dark' ? dark : light;
}

/** Android ignores fontWeight on a custom font, so each weight is its own family. */
export const FONT = {
  regular: 'Montserrat_400Regular',
  semi: 'Montserrat_600SemiBold',
  bold: 'Montserrat_700Bold',
};
