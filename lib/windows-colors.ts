/** Windows Personalization accent presets, in swatch order. */
export const WINDOWS_ACCENT_COLORS = [
  '#FFB900',
  '#FF8C00',
  '#F7630C',
  '#CA5010',
  '#DA3B01',
  '#EF6950',
  '#D13438',
  '#FF4343',
  '#E74856',
  '#E81123',
  '#EA005E',
  '#C30052',
  '#E3008C',
  '#BF0077',
  '#C239B3',
  '#9A0089',
  '#0078D7',
  '#0063B1',
  '#8E8CD8',
  '#6B69D6',
  '#8764B8',
  '#744DA9',
  '#B146C2',
  '#881798',
  '#0099BC',
  '#2D7D9A',
  '#00B7C3',
  '#038387',
  '#00B294',
  '#018574',
  '#00CC6A',
  '#10893E',
  '#7A7574',
  '#5D5A58',
  '#68768A',
  '#515C6B',
  '#567C73',
  '#486860',
  '#498205',
  '#107C10',
  '#767676',
  '#4C4A48',
  '#69797E',
  '#4A5459',
  '#647C64',
  '#525E54',
  '#847545',
  '#7E735F',
] as const;

type WindowsAccent = (typeof WINDOWS_ACCENT_COLORS)[number];

/** Map previous named presets to a similar Windows swatch when reading saved preferences. */
const LEGACY_ACCENTS = new Map<string, WindowsAccent>([
  ['rayburst', '#744DA9'],
  ['amber', '#FFB900'],
  ['space', '#6B69D6'],
  ['mint', '#00B294'],
  ['rose', '#E74856'],
  ['coral', '#F7630C'],
  ['glacier', '#00B7C3'],
  ['evergreen', '#10893E'],
  ['graphite', '#68768A'],
  ['sakura', '#B146C2'],
]);

export function normalizeAccentPreference(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  return LEGACY_ACCENTS.get(value) ?? (value.startsWith('#') ? value.toUpperCase() : value);
}
