import {
  argbFromHex,
  hexFromArgb,
  themeFromSourceColor,
  CorePalette,
  Contrast,
  Hct,
  customColor,
  type Theme,
} from '@material/material-color-utilities';
import type { UiPrefs } from '@/lib/schema';

export const DEFAULT_WINDOWS_ACCENT = '#0078D7';

export function resolveAccentSeed(scheme: UiPrefs['colorScheme']): string {
  return scheme === 'system' ? DEFAULT_WINDOWS_ACCENT : scheme;
}

function hexToRgb(hex: string): [number, number, number] {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}

function withAlpha(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function rgbToHsl(r: number, g: number, b: number): [number, number, number] {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  let h = 0;
  if (max === rn) h = ((gn - bn) / d + (gn < bn ? 6 : 0)) / 6;
  else if (max === gn) h = ((bn - rn) / d + 2) / 6;
  else h = ((rn - gn) / d + 4) / 6;
  return [h * 360, s, l];
}

function hslToHex(h: number, s: number, l: number): string {
  const hn = ((h % 360) + 360) % 360;
  const sn = Math.min(1, Math.max(0, s));
  const ln = Math.min(1, Math.max(0, l));
  const c = (1 - Math.abs(2 * ln - 1)) * sn;
  const x = c * (1 - Math.abs(((hn / 60) % 2) - 1));
  const m = ln - c / 2;
  let r = 0;
  let g = 0;
  let b = 0;
  if (hn < 60) [r, g, b] = [c, x, 0];
  else if (hn < 120) [r, g, b] = [x, c, 0];
  else if (hn < 180) [r, g, b] = [0, c, x];
  else if (hn < 240) [r, g, b] = [0, x, c];
  else if (hn < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  const toByte = (v: number) => Math.round((v + m) * 255).toString(16).padStart(2, '0');
  return `#${toByte(r)}${toByte(g)}${toByte(b)}`;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Derive a WinUI 3 / Windows 11 6-step accent ramp (Light3..Light1, Base, Dark1..Dark3)
 * using HSL lightness steps while preserving saturation so Dark mode Light2/Light3
 * stay crisp and vivid (e.g. #0078D7 -> ~#57B2FF / #99D1FF) and Light mode Dark1
 * stays rich (e.g. ~#0065B8).
 */
export function buildWinUiAccentRamp(seedHex: string) {
  const base = hexFromArgb(argbFromHex(seedHex));
  const [r, g, b] = hexToRgb(base);
  const [h, s, l] = rgbToHsl(r, g, b);

  // Subtle cyan shift on Windows blue accents matches Win11's native ramp feel.
  const lightHue = h >= 195 && h <= 225 ? h - 7 : h;

  const light1 = hslToHex(lightHue, Math.min(1, s * 1.02), clamp(l + 0.12, 0.52, 0.62));
  const light2 = hslToHex(lightHue, Math.min(1, s * 1.05), clamp(l + 0.25, 0.65, 0.72));
  const light3 = hslToHex(lightHue, Math.min(1, s * 1.02), clamp(l + 0.38, 0.78, 0.85));

  const dark1 = hslToHex(h, s, clamp(l - 0.06, 0.28, 0.39));
  const dark2 = hslToHex(h, s, clamp(l - 0.13, 0.21, 0.31));
  const dark3 = hslToHex(h, s, clamp(l - 0.2, 0.15, 0.24));

  return { base, light1, light2, light3, dark1, dark2, dark3 };
}

function pickOnAccent(fillHex: string): { primary: string; secondary: string } {
  const tone = Hct.fromInt(argbFromHex(fillHex)).tone;
  const whiteContrast = Contrast.ratioOfTones(tone, 100);
  const blackContrast = Contrast.ratioOfTones(tone, 0);
  return blackContrast >= whiteContrast
    ? { primary: '#000000', secondary: 'rgba(0, 0, 0, 0.5)' }
    : { primary: '#ffffff', secondary: 'rgba(255, 255, 255, 0.7)' };
}

// ─── M3 Palette → CSS Variables ─────────────────────────

const MCU_TO_CSS: Record<string, string> = {
  primary: '--color-primary',
  onPrimary: '--color-on-primary',
  primaryContainer: '--color-primary-container',
  onPrimaryContainer: '--color-on-primary-container',
  surface: '--color-surface',
  onSurface: '--color-on-surface',
  onSurfaceVariant: '--color-on-surface-variant',
  outline: '--color-outline',
  outlineVariant: '--color-outline-variant',
  error: '--color-error',
  onError: '--color-on-error',
  errorContainer: '--color-error-container',
  tertiary: '--color-tertiary',
  onTertiary: '--color-on-tertiary',
  inverseSurface: '--color-inverse-surface',
  inverseOnSurface: '--color-on-inverse-surface',
};

export const SURFACE_TONES = {
  light: {
    '--color-surface-dim': 84,
    '--color-surface-container-lowest': 98,
    '--color-surface-container-low': 94,
    '--color-surface-container': 91,
    '--color-surface-container-high': 88,
    '--color-surface-container-highest': 85,
  },
  dark: {
    '--color-surface-dim': 6,
    '--color-surface-container-lowest': 4,
    '--color-surface-container-low': 10,
    '--color-surface-container': 12,
    '--color-surface-container-high': 17,
    '--color-surface-container-highest': 22,
  },
} as const;

const SEMANTIC_SEEDS = {
  info: '#0061A4',
  success: '#386A20',
  warning: '#7C5800',
  error: '#BA1A1A',
} as const;

export function semanticRoles(theme: Theme, dark: boolean) {
  return Object.fromEntries(
    Object.entries(SEMANTIC_SEEDS).map(([name, seed]) => {
      const group = customColor(theme.source, { name, value: argbFromHex(seed), blend: true });
      const role = dark ? group.dark : group.light;
      const palette = CorePalette.of(group.value).a1;
      return [
        name,
        {
          color: hexFromArgb(role.color),
          onColor: hexFromArgb(role.onColor),
          container: hexFromArgb(role.colorContainer),
          onContainer: hexFromArgb(role.onColorContainer),
          hover: hexFromArgb(palette.tone(dark ? 70 : Contrast.darker(100, 4.6))),
          pressed: hexFromArgb(palette.tone(dark ? 90 : 30)),
        },
      ];
    }),
  );
}

interface ThemeVarsInput {
  readonly seedHex: string;
  readonly isDark: boolean;
}

/** Generate every themed CSS custom property for a seed + mode. */
export function createThemeVars({ seedHex, isDark }: ThemeVarsInput): Record<string, string> {
  const accent = argbFromHex(seedHex);
  const ramp = buildWinUiAccentRamp(seedHex);
  const fillDefault = isDark ? ramp.light2 : ramp.dark1;
  const onAccent = pickOnAccent(fillDefault);
  const m3Theme = themeFromSourceColor(accent);
  const scheme = isDark ? m3Theme.schemes.dark : m3Theme.schemes.light;
  const json = scheme.toJSON() as Record<string, number>;
  const vars: Record<string, string> = {
    '--SystemAccentColor': ramp.base,
    '--SystemAccentColorLight1': ramp.light1,
    '--SystemAccentColorLight2': ramp.light2,
    '--SystemAccentColorLight3': ramp.light3,
    '--SystemAccentColorDark1': ramp.dark1,
    '--SystemAccentColorDark2': ramp.dark2,
    '--SystemAccentColorDark3': ramp.dark3,
    '--color-accent': fillDefault,
    '--color-accent-hover': withAlpha(fillDefault, 0.9),
    '--color-accent-pressed': withAlpha(fillDefault, 0.8),
    '--color-accent-text': isDark ? ramp.light3 : ramp.dark2,
    '--color-accent-text-secondary': isDark ? ramp.light3 : ramp.dark3,
    '--color-accent-text-tertiary': fillDefault,
    '--color-on-accent': onAccent.primary,
    '--color-on-accent-secondary': onAccent.secondary,
  };

  for (const [mcuKey, cssVar] of Object.entries(MCU_TO_CSS)) {
    const argb = json[mcuKey];
    if (argb !== undefined) vars[cssVar] = hexFromArgb(argb);
  }

  const neutral = m3Theme.palettes.neutral;
  for (const [cssVar, tone] of Object.entries(SURFACE_TONES[isDark ? 'dark' : 'light'])) {
    vars[cssVar] = hexFromArgb(neutral.tone(tone));
  }

  const primary = hexFromArgb(scheme.primary);
  vars['--color-brand'] = primary;
  for (const [name, role] of Object.entries(semanticRoles(m3Theme, isDark))) {
    vars[`--color-${name}`] = role.color;
    vars[`--color-on-${name}`] = role.onColor;
    vars[`--color-${name}-container`] = role.container;
    vars[`--color-on-${name}-container`] = role.onContainer;
  }

  const palette = m3Theme.palettes.primary;
  vars['--color-primary-light-5'] = hexFromArgb(palette.tone(isDark ? 30 : 80));
  vars['--color-primary-light-9'] = hexFromArgb(palette.tone(isDark ? 10 : 95));

  const sr = (scheme.onSurface >> 16) & 0xff;
  const sg = (scheme.onSurface >> 8) & 0xff;
  const sb = scheme.onSurface & 0xff;
  vars['--color-scrollbar-thumb'] = `rgba(${sr}, ${sg}, ${sb}, ${isDark ? 0.22 : 0.3})`;

  return vars;
}
