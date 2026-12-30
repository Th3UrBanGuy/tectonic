export type ThemeCornerStyle = 'sharp' | 'editorial' | 'soft';

export interface TectonicThemeConfig {
  presetId: string;
  bg: string;
  accent: string;
  ink?: string;
  cornerStyle: ThemeCornerStyle;
  calmMotion: boolean;
}

export interface SavedCustomTheme {
  id: string;
  name: string;
  bg: string;
  accent: string;
  ink?: string;
  cornerStyle: ThemeCornerStyle;
}

export interface ThemePreset {
  id: string;
  name: string;
  bg: string;
  accent: string;
  cornerStyle: ThemeCornerStyle;
}

export interface DerivedThemeTokens {
  bg: string;
  band: string;
  surface: string;
  card: string;
  headerBg: string;
  ink: string;
  muted: string;
  border: string;
  accent: string;
  accentText: string;
  radiusCard: string;
  isDark: boolean;
}

export const THEME_STORAGE_KEY = 'tectonic-theme-config-v1';
export const SAVED_THEMES_STORAGE_KEY = 'tectonic-saved-themes-v1';

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'archival-paper',
    name: 'Archival Paper',
    bg: '#F3F1EC',
    accent: '#F0287A',
    cornerStyle: 'editorial',
  },
  {
    id: 'stark-studio',
    name: 'Stark Studio',
    bg: '#FFFFFF',
    accent: '#2563EB',
    cornerStyle: 'sharp',
  },
  {
    id: 'sage-stone',
    name: 'Sage Stone',
    bg: '#E8EFEA',
    accent: '#0F766E',
    cornerStyle: 'editorial',
  },
  {
    id: 'warm-sand',
    name: 'Warm Sand',
    bg: '#F5EBDC',
    accent: '#D9480F',
    cornerStyle: 'soft',
  },
  {
    id: 'porcelain-mono',
    name: 'Porcelain Mono',
    bg: '#FAFAF9',
    accent: '#111111',
    cornerStyle: 'editorial',
  },
  {
    id: 'midnight-teal',
    name: 'Midnight Teal',
    bg: '#07181A',
    accent: '#2DD4BF',
    cornerStyle: 'soft',
  },
  {
    id: 'royal-violet',
    name: 'Royal Violet',
    bg: '#140F26',
    accent: '#A78BFA',
    cornerStyle: 'editorial',
  },
  {
    id: 'noir-ink',
    name: 'Noir Ink',
    bg: '#0E1015',
    accent: '#FF3D8B',
    cornerStyle: 'editorial',
  },
];

export const DEFAULT_THEME_CONFIG: TectonicThemeConfig = {
  presetId: 'archival-paper',
  bg: '#F3F1EC',
  accent: '#F0287A',
  cornerStyle: 'editorial',
  calmMotion: false,
};

function clampChannel(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

export function normalizeHex(hex: string, fallback = '#F3F1EC'): string {
  const cleaned = hex.trim().replace(/^#/, '');
  if (/^[0-9a-fA-F]{3}$/.test(cleaned)) {
    const expanded = cleaned
      .split('')
      .map((ch) => ch + ch)
      .join('');
    return `#${expanded.toUpperCase()}`;
  }
  if (/^[0-9a-fA-F]{6}$/.test(cleaned)) {
    return `#${cleaned.toUpperCase()}`;
  }
  return fallback;
}

export function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const safe = normalizeHex(hex);
  return {
    r: parseInt(safe.slice(1, 3), 16),
    g: parseInt(safe.slice(3, 5), 16),
    b: parseInt(safe.slice(5, 7), 16),
  };
}

function rgbToHex(r: number, g: number, b: number): string {
  const toHex = (n: number) => clampChannel(n).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

export function getRelativeLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  const toLinear = (c: number) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function shiftColor(hex: string, delta: number): string {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHex(r + delta, g + delta, b + delta);
}

export function computeDerivedThemeTokens(config: TectonicThemeConfig): DerivedThemeTokens {
  const bg = normalizeHex(config.bg, DEFAULT_THEME_CONFIG.bg);
  const accent = normalizeHex(config.accent, DEFAULT_THEME_CONFIG.accent);
  const luminance = getRelativeLuminance(bg);
  const isDark = luminance < 0.26;
  const { r, g, b } = hexToRgb(bg);

  const band = isDark ? shiftColor(bg, 10) : shiftColor(bg, -9);
  const surface = isDark ? shiftColor(bg, 18) : shiftColor(bg, 6);
  const card = isDark ? shiftColor(bg, 22) : '#FFFFFF';
  const headerBg = `rgba(${r}, ${g}, ${b}, 0.9)`;

  const defaultInk = isDark ? '#F3F1EC' : '#111111';
  const ink = config.ink ? normalizeHex(config.ink, defaultInk) : defaultInk;
  const muted = isDark ? '#A8ACB8' : '#555555';
  const border = isDark ? 'rgba(255, 255, 255, 0.14)' : 'rgba(17, 17, 17, 0.11)';

  const accentLum = getRelativeLuminance(accent);
  const accentText = !isDark && accentLum > 0.45 ? shiftColor(accent, -55) : accent;

  const radiusCard =
    config.cornerStyle === 'sharp'
      ? '8px'
      : config.cornerStyle === 'soft'
        ? '24px'
        : '16px';

  return {
    bg,
    band,
    surface,
    card,
    headerBg,
    ink,
    muted,
    border,
    accent,
    accentText,
    radiusCard,
    isDark,
  };
}

export function applyThemeCssVariables(tokens: DerivedThemeTokens): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.style.setProperty('--tc-bg', tokens.bg);
  root.style.setProperty('--tc-band', tokens.band);
  root.style.setProperty('--tc-surface', tokens.surface);
  root.style.setProperty('--tc-card', tokens.card);
  root.style.setProperty('--tc-header-bg', tokens.headerBg);
  root.style.setProperty('--tc-ink', tokens.ink);
  root.style.setProperty('--tc-muted', tokens.muted);
  root.style.setProperty('--tc-border', tokens.border);
  root.style.setProperty('--tc-accent', tokens.accent);
  root.style.setProperty('--tc-accent-text', tokens.accentText);
  root.style.setProperty('--tc-radius', tokens.radiusCard);
}

export function loadSavedThemeConfig(): TectonicThemeConfig {
  if (typeof window === 'undefined') return DEFAULT_THEME_CONFIG;
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (!raw) return DEFAULT_THEME_CONFIG;
    const parsed = JSON.parse(raw) as Partial<TectonicThemeConfig>;
    return {
      presetId: typeof parsed.presetId === 'string' ? parsed.presetId : 'custom',
      bg: normalizeHex(parsed.bg || DEFAULT_THEME_CONFIG.bg),
      accent: normalizeHex(parsed.accent || DEFAULT_THEME_CONFIG.accent),
      ink: typeof parsed.ink === 'string' && parsed.ink.trim() ? normalizeHex(parsed.ink, '') || undefined : undefined,
      cornerStyle:
        parsed.cornerStyle === 'sharp' ||
        parsed.cornerStyle === 'soft' ||
        parsed.cornerStyle === 'editorial'
          ? parsed.cornerStyle
          : 'editorial',
      calmMotion: Boolean(parsed.calmMotion),
    };
  } catch {
    return DEFAULT_THEME_CONFIG;
  }
}

export function saveThemeConfig(config: TectonicThemeConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, JSON.stringify(config));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSavedCustomThemes(): SavedCustomTheme[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SAVED_THEMES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is SavedCustomTheme => Boolean(item && typeof item.id === 'string' && typeof item.bg === 'string' && typeof item.accent === 'string'))
      .map((item) => ({
        id: item.id,
        name: typeof item.name === 'string' && item.name.trim() ? item.name.trim().slice(0, 28) : 'Custom Theme',
        bg: normalizeHex(item.bg, DEFAULT_THEME_CONFIG.bg),
        accent: normalizeHex(item.accent, DEFAULT_THEME_CONFIG.accent),
        ink: typeof item.ink === 'string' && item.ink.trim() ? normalizeHex(item.ink, '') || undefined : undefined,
        cornerStyle:
          item.cornerStyle === 'sharp' || item.cornerStyle === 'soft' || item.cornerStyle === 'editorial'
            ? item.cornerStyle
            : 'editorial',
      }));
  } catch {
    return [];
  }
}

export function saveCustomThemes(themes: SavedCustomTheme[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(SAVED_THEMES_STORAGE_KEY, JSON.stringify(themes));
  } catch {
    // Ignore storage quota errors
  }
}
