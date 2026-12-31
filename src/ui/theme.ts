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

export const COLOURS = ['blue', 'teal', 'violet', 'rose'] as const;
export type Colour = (typeof COLOURS)[number];

type Tint = Pick<Theme, 'primary' | 'soft' | 'same' | 'selected'>;
const TINTS: Record<Exclude<Colour, 'blue'>, { light: Tint; dark: Tint }> = {
  teal: {
    light: { primary: '#0F8A7E', soft: '#E9F6F4', same: '#CDEBE7', selected: '#A9DDD6' },
    dark: { primary: '#4FC7B8', soft: '#1C3134', same: '#1F4A47', selected: '#22665F' },
  },
  violet: {
    light: { primary: '#7257C9', soft: '#F1EEFB', same: '#E2DAF8', selected: '#CDC0F2' },
    dark: { primary: '#A993EE', soft: '#29263F', same: '#3A3262', selected: '#4D3F87' },
  },
  rose: {
    light: { primary: '#C8487A', soft: '#FBEDF3', same: '#F8D6E4', selected: '#F1BBD1' },
    dark: { primary: '#EE86AE', soft: '#372531', same: '#57304A', selected: '#7A3C5E' },
  },
};

export function useTheme(): Theme {
  const colour = useStore((s) => (s.premium ? s.settings.colour : 'blue'));
  const system = useColorScheme();
  const preference = useStore((s) => s.settings.theme);
  const scheme = preference === 'system' ? system : preference;
  const base = scheme === 'dark' ? dark : light;
  return colour === 'blue' ? base : { ...base, ...TINTS[colour][base.dark ? 'dark' : 'light'] };
}

/** Android ignores fontWeight on a custom font, so each weight is its own family. */
export const FONT = {
  regular: 'Montserrat_400Regular',
  semi: 'Montserrat_600SemiBold',
  bold: 'Montserrat_700Bold',
};
