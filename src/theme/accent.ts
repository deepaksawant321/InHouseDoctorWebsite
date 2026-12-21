// Brand accent colours are tuned for light backgrounds. On the dark theme they are too dim, so
// they are swapped for lighter equivalents of the same hue.
const DARK_ACCENTS: Record<string, string> = {
  '#0A5CB8': '#5BA8F0',
  '#2B8CE6': '#6DB6F5',
  '#14B5A5': '#2DD4BF',
  '#9333EA': '#C084FC',
  '#0284C7': '#38BDF8',
};

export const accent = (color: string, isDark: boolean) => (isDark ? DARK_ACCENTS[color] ?? color : color);

// Darker shades of the accents that pass WCAG 1.4.3 (4.5:1) for small text on white, or with white text on top.
// Measured on #FFFFFF: #14B5A5 2.57 -> #0F766E 5.47; #2B8CE6 3.50 -> #1D6FC0 5.14; #0284C7 4.10 -> #0369A1 5.93.
const STRONG_ACCENTS: Record<string, string> = {
  '#14B5A5': '#0F766E',
  '#2B8CE6': '#1D6FC0',
  '#0284C7': '#0369A1',
};

/** The accent dark enough to sit behind white text, in either theme. */
export const strongAccent = (color: string) => STRONG_ACCENTS[color] ?? color;

/** The accent to use for small text: the dark shade on the light theme, the light shade on the dark theme. */
export const accentText = (color: string, isDark: boolean) => (isDark ? accent(color, true) : strongAccent(color));
