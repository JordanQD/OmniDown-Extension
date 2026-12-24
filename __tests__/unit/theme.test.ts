import { describe, expect, it } from 'vitest';
import { argbFromHex, Hct, Contrast } from '@material/material-color-utilities';
import { createThemeVars } from '@/shared/theme';

describe('Rayburst Connect theme', () => {
  it('maps the selected accent differently in light and dark modes with readable contrast', () => {
    for (const hex of ['#0078D7', '#0063B1', '#888888', '#F0E050']) {
      const light = createThemeVars({ seedHex: hex, isDark: false });
      const dark = createThemeVars({ seedHex: hex, isDark: true });
      expect(light['--SystemAccentColor']).toBe(hex.toLowerCase());
      expect(dark['--SystemAccentColor']).toBe(hex.toLowerCase());
      expect(light['--color-accent']).not.toBe(dark['--color-accent']);

      const lightTone = Hct.fromInt(argbFromHex(light['--color-accent']!)).tone;
      const darkTone = Hct.fromInt(argbFromHex(dark['--color-accent']!)).tone;
      expect(darkTone).toBeGreaterThan(lightTone);

      for (const vars of [light, dark]) {
        const accent = Hct.fromInt(argbFromHex(vars['--color-accent']!)).tone;
        const label = Hct.fromInt(argbFromHex(vars['--color-on-accent']!)).tone;
        expect(Contrast.ratioOfTones(accent, label)).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  it('keeps state colors distinct and their labels readable in both modes', () => {
    for (const isDark of [false, true]) {
      const vars = createThemeVars({ seedHex: '#7B3ED1', isDark });
      for (const role of ['primary', 'warning', 'error', 'success', 'info']) {
        const background = Hct.fromInt(argbFromHex(vars[`--color-${role}`]!)).tone;
        const foreground = Hct.fromInt(argbFromHex(vars[`--color-on-${role}`]!)).tone;
        expect(Contrast.ratioOfTones(background, foreground)).toBeGreaterThanOrEqual(4.5);
      }
      expect(vars['--color-warning']).not.toBe(vars['--color-primary']);
    }
  });
});
