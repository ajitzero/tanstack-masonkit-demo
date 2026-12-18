import { useDarkStyle, useResolvedDark } from '../theme';

/**
 * Colors for the native chrome that app.css can't reach: the tab bars, and Android's headers, which take colors
 * as properties. The screens themselves follow the phone through app.css's .ns-dark rules.
 */
export interface Chrome {
  background: string;
  text: string;
  accent: string;
  bar: string;
  barSelected: string;
  barOther: string;
  barIndicator: string;
}

const LIGHT: Chrome = {
  background: '#f5f6f8',
  text: '#0f172a',
  accent: '#059669',
  bar: '#ffffff',
  barSelected: '#047857',
  barOther: '#475569',
  barIndicator: '#d1fae5',
};

const DARK: Chrome = {
  background: '#0b0f17',
  text: '#f1f5f9',
  accent: '#34d399',
  bar: '#111722',
  barSelected: '#6ee7b7',
  barOther: '#8591a5',
  barIndicator: '#064e3b',
};

/** The dark theme's colors with the backgrounds taken to black, and the surfaces left dark gray above them. */
const BLACK: Chrome = { ...DARK, background: '#000000', bar: '#000000', barIndicator: '#1f2937' };

/** The chrome's colors for the appearance in effect, re-rendering when the phone or the setting switches. */
export function useChrome(): Chrome {
  const dark = useResolvedDark();
  const black = useDarkStyle() === 'black';
  if (!dark) return LIGHT;
  return black ? BLACK : DARK;
}
