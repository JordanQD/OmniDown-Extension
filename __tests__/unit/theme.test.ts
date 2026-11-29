import { describe, expect, it } from 'vitest';
import { argbFromHex, Hct, Contrast } from '@material/material-color-utilities';
import { createThemeVars } from '@/shared/theme';

describe('Rayburst Connect theme', () => {
  it('preserves the selected accent and gives its label contrast in both modes', () => {
    for (const isDark of [false, true]) {
      for (const hex of ['#0063B1', '#888888', '#F0E050']) {
        const vars = createThemeVars({ seedHex: hex, isDark });
        expect(vars['--color-accent']).toBe(hex.toLowerCase());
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
