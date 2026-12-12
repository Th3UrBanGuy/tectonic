import { useEffect, useRef, useState } from 'react';
import { Bookmark, Check, ChevronDown, Palette, RotateCcw, Trash2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  computeDerivedThemeTokens,
  DEFAULT_THEME_CONFIG,
  loadSavedCustomThemes,
  normalizeHex,
  saveCustomThemes,
  THEME_PRESETS,
  type SavedCustomTheme,
  type TectonicThemeConfig,
  type ThemeCornerStyle,
} from '../utils/themeSystem';

interface ThemeDropdownProps {
  theme: TectonicThemeConfig;
  onChange: (next: TectonicThemeConfig) => void;
}

const CORNER_OPTIONS: { id: ThemeCornerStyle; label: string }[] = [
  { id: 'sharp', label: 'Sharp' },
  { id: 'editorial', label: 'Editorial' },
  { id: 'soft', label: 'Soft' },
];

export function ThemeDropdown({ theme, onChange }: ThemeDropdownProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [open, setOpen] = useState(false);
  const [savedThemes, setSavedThemes] = useState<SavedCustomTheme[]>(loadSavedCustomThemes);
  const [themeName, setThemeName] = useState('');
  const [justSaved, setJustSaved] = useState(false);

  const [bgInput, setBgInput] = useState(theme.bg);
  const [accentInput, setAccentInput] = useState(theme.accent);
  const derivedTokens = computeDerivedThemeTokens(theme);
  const [inkInput, setInkInput] = useState(theme.ink || derivedTokens.ink);

  useEffect(() => {
    setBgInput(theme.bg);
  }, [theme.bg]);

  useEffect(() => {
    setAccentInput(theme.accent);
  }, [theme.accent]);

  useEffect(() => {
    setInkInput(theme.ink || derivedTokens.ink);
  }, [theme.ink, derivedTokens.ink]);

  useEffect(() => {
    if (!open) return;

    const handleOutsideClick = (event: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    window.addEventListener('pointerdown', handleOutsideClick);
    window.addEventListener('keydown', handleEscape);
    return () => {
      window.removeEventListener('pointerdown', handleOutsideClick);
      window.removeEventListener('keydown', handleEscape);
    };
  }, [open]);

  const commitHexField = (field: 'bg' | 'accent' | 'ink', raw: string) => {
    const cleaned = raw.trim().replace(/^#/, '');
    if (/^[0-9a-fA-F]{3}$/.test(cleaned) || /^[0-9a-fA-F]{6}$/.test(cleaned)) {
      const normalized = normalizeHex(raw);
      onChange({
        ...theme,
        presetId: 'custom',
        [field]: normalized,
      });
    }
  };

  const handleSaveCustomTheme = () => {
    const id = `saved-${Date.now()}`;
    const label = themeName.trim() || `My Palette ${savedThemes.length + 1}`;
    const entry: SavedCustomTheme = {
      id,
      name: label.slice(0, 28),
      bg: theme.bg,
      accent: theme.accent,
      ink: theme.ink,
      cornerStyle: theme.cornerStyle,
    };
    const nextSaved = [entry, ...savedThemes].slice(0, 8);
    setSavedThemes(nextSaved);
    saveCustomThemes(nextSaved);
    onChange({ ...theme, presetId: id });
    setThemeName('');
    setJustSaved(true);
    window.setTimeout(() => setJustSaved(false), 1800);
  };

  const handleDeleteSavedTheme = (id: string) => {
    const nextSaved = savedThemes.filter((item) => item.id !== id);
    setSavedThemes(nextSaved);
    saveCustomThemes(nextSaved);
    if (theme.presetId === id) {
      onChange({ ...theme, presetId: 'custom' });
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label="Open theme customization menu"
        className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-[var(--tc-border)] bg-[var(--tc-card)] px-2.5 text-[11px] font-semibold text-[var(--tc-ink)] shadow-xs transition-colors hover:border-[var(--tc-accent)] sm:px-3 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--tc-accent)]"
      >
        <span
          aria-hidden="true"
          className="inline-flex h-3.5 w-3.5 items-center justify-center rounded-full border border-black/15"
          style={{ backgroundColor: theme.bg }}
        >
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: theme.accent }}
          />
        </span>
        <span className="hidden sm:inline">Theme</span>
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            role="dialog"
            aria-label="Theme customizer"
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.98 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="fixed top-[68px] right-4 z-50 w-[min(344px,calc(100vw-32px))] max-h-[82svh] overflow-y-auto rounded-2xl border border-black/12 bg-white p-4 text-[#111111] shadow-[0_24px_56px_rgba(0,0,0,0.22)] sm:absolute sm:top-full sm:right-0 sm:mt-2.5"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-black/10 pb-3">
              <div className="flex items-center gap-2">
                <Palette className="h-3.5 w-3.5 text-[#F0287A]" aria-hidden="true" />
                <span className="font-mono text-[11px] font-semibold tracking-[0.06em] uppercase">
                  Theme Studio
                </span>
              </div>

              <button
                type="button"
                onClick={() => onChange(DEFAULT_THEME_CONFIG)}
                className="inline-flex cursor-pointer items-center gap-1 font-mono text-[10px] font-semibold text-[#555555] uppercase transition-colors hover:text-[#111111]"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Reset</span>
              </button>
            </div>

            {/* Custom Background, Accent & Text Colors */}
            <div className="mt-3.5">
              <div className="flex items-center justify-between">
                <span className="font-mono text-[10px] font-semibold tracking-[0.08em] text-[#555555] uppercase">
                  Custom Colors
                </span>
                <span className="font-mono text-[9.5px] font-medium text-[#0F766E]">
                  Auto-saved
                </span>
              </div>

              <div className="mt-2 grid grid-cols-2 gap-2">
                <div className="flex flex-col gap-1.5 rounded-xl border border-black/10 bg-[#F8F7F4] p-2.5">
                  <span className="text-[11px] font-semibold text-[#222222]">Background</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      aria-label="Custom background color"
                      value={theme.bg}
                      onChange={(e) =>
                        onChange({
                          ...theme,
                          presetId: 'custom',
                          bg: e.target.value.toUpperCase(),
                        })
                      }
                      className="h-6 w-7 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                    <input
                      type="text"
                      aria-label="Background hex code"
                      value={bgInput}
                      onChange={(e) => {
                        setBgInput(e.target.value.toUpperCase());
                        commitHexField('bg', e.target.value);
                      }}
                      onBlur={() => setBgInput(theme.bg)}
                      className="w-full min-w-0 rounded border border-black/10 bg-white px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#222222] uppercase tabular-nums focus:border-[#111111] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex flex-col gap-1.5 rounded-xl border border-black/10 bg-[#F8F7F4] p-2.5">
                  <span className="text-[11px] font-semibold text-[#222222]">Accent</span>
                  <div className="flex items-center gap-1.5">
                    <input
                      type="color"
                      aria-label="Custom accent color"
                      value={theme.accent}
                      onChange={(e) =>
                        onChange({
                          ...theme,
                          presetId: 'custom',
                          accent: e.target.value.toUpperCase(),
                        })
                      }
                      className="h-6 w-7 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
                    />
                    <input
                      type="text"
                      aria-label="Accent hex code"
                      value={accentInput}
                      onChange={(e) => {
                        setAccentInput(e.target.value.toUpperCase());
                        commitHexField('accent', e.target.value);
                      }}
                      onBlur={() => setAccentInput(theme.accent)}
                      className="w-full min-w-0 rounded border border-black/10 bg-white px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#222222] uppercase tabular-nums focus:border-[#111111] focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Text / Ink Color */}
              <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-black/10 bg-[#F8F7F4] p-2.5">
                <div className="flex items-center gap-2 min-w-0">
                  <input
                    type="color"
                    aria-label="Custom text color"
                    value={theme.ink || derivedTokens.ink}
                    onChange={(e) =>
                      onChange({
                        ...theme,
                        presetId: 'custom',
                        ink: e.target.value.toUpperCase(),
                      })
                    }
                    className="h-6 w-7 shrink-0 cursor-pointer rounded border-0 bg-transparent p-0"
                  />
                  <div className="min-w-0">
                    <span className="block text-[11px] font-semibold text-[#222222]">
                      Text / Ink
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    aria-label="Text hex code"
                    value={inkInput}
                    onChange={(e) => {
                      setInkInput(e.target.value.toUpperCase());
                      commitHexField('ink', e.target.value);
                    }}
                    onBlur={() => setInkInput(theme.ink || derivedTokens.ink)}
                    className="w-[74px] rounded border border-black/10 bg-white px-1.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#222222] uppercase tabular-nums focus:border-[#111111] focus:outline-none"
                  />
                  {theme.ink && (
                    <button
                      type="button"
                      onClick={() => onChange({ ...theme, ink: undefined })}
                      className="cursor-pointer rounded border border-black/15 bg-white px-1.5 py-0.5 font-mono text-[9.5px] font-semibold text-[#555555] hover:text-[#111111]"
                    >
                      Auto
                    </button>
                  )}
                </div>
              </div>

              {/* Save Palette Control */}
              <div className="mt-2.5 flex items-center gap-1.5">
                <input
                  type="text"
                  value={themeName}
                  onChange={(e) => setThemeName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleSaveCustomTheme();
                    }
                  }}
                  placeholder="Name this palette..."
                  maxLength={28}
                  aria-label="Custom theme name"
                  className="min-w-0 flex-1 rounded-xl border border-black/12 bg-[#F8F7F4] px-2.5 py-1.5 text-[11px] text-[#111111] placeholder:text-[#777777] focus:border-[#111111] focus:bg-white focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleSaveCustomTheme}
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl bg-[#111111] px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-[#F0287A]"
                >
                  {justSaved ? (
                    <>
                      <Check className="h-3 w-3" aria-hidden="true" />
                      <span>Saved</span>
                    </>
                  ) : (
                    <>
                      <Bookmark className="h-3 w-3" aria-hidden="true" />
                      <span>Save</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* User Saved Themes */}
            {savedThemes.length > 0 && (
              <div className="mt-4 border-t border-black/10 pt-3.5">
                <div className="font-mono text-[10px] font-semibold tracking-[0.08em] text-[#555555] uppercase">
                  Your Saved Palettes ({savedThemes.length})
                </div>
                <div className="mt-2 grid grid-cols-1 gap-1.5">
                  {savedThemes.map((saved) => {
                    const isActive = theme.presetId === saved.id;
                    return (
                      <div
                        key={saved.id}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 transition-colors ${
                          isActive
                            ? 'border-[#111111] bg-[#111111] text-white'
                            : 'border-black/10 bg-[#F8F7F4] text-[#111111] hover:border-black/30'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            onChange({
                              ...theme,
                              presetId: saved.id,
                              bg: saved.bg,
                              accent: saved.accent,
                              ink: saved.ink,
                              cornerStyle: saved.cornerStyle,
                            })
                          }
                          className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left text-xs font-semibold"
                        >
                          <span
                            aria-hidden="true"
                            className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-black/15"
                            style={{ backgroundColor: saved.bg }}
                          >
                            <span
                              className="h-2 w-2 rounded-full"
                              style={{ backgroundColor: saved.accent }}
                            />
                          </span>
                          <span className="truncate">{saved.name}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteSavedTheme(saved.id)}
                          aria-label={`Delete ${saved.name}`}
                          className={`inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors ${
                            isActive
                              ? 'text-white/70 hover:bg-white/15 hover:text-white'
                              : 'text-[#666666] hover:bg-black/10 hover:text-[#111111]'
                          }`}
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Presets */}
            <div className="mt-4 border-t border-black/10 pt-3.5">
              <div className="font-mono text-[10px] font-semibold tracking-[0.08em] text-[#555555] uppercase">
                Surface Presets
              </div>
              <div className="mt-2 grid grid-cols-1 gap-1.5">
                {THEME_PRESETS.map((preset) => {
                  const isActive = theme.presetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() =>
                        onChange({
                          ...theme,
                          presetId: preset.id,
                          bg: preset.bg,
                          accent: preset.accent,
                          ink: undefined,
                          cornerStyle: preset.cornerStyle,
                        })
                      }
                      className={`flex cursor-pointer items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-semibold transition-colors ${
                        isActive
                          ? 'border-[#111111] bg-[#111111] text-white'
                          : 'border-black/10 bg-[#F8F7F4] text-[#111111] hover:border-black/30'
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-black/15"
                          style={{ backgroundColor: preset.bg }}
                        >
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: preset.accent }}
                          />
                        </span>
                        <span>{preset.name}</span>
                      </span>

                      {isActive && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Corner Geometry */}
            <div className="mt-4 border-t border-black/10 pt-3.5">
              <div className="font-mono text-[10px] font-semibold tracking-[0.08em] text-[#555555] uppercase">
                Surface Corners
              </div>

              <div className="mt-2 grid grid-cols-3 gap-1 rounded-xl border border-black/10 bg-[#F8F7F4] p-1">
                {CORNER_OPTIONS.map((opt) => {
                  const isActive = theme.cornerStyle === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => onChange({ ...theme, cornerStyle: opt.id })}
                      className={`cursor-pointer rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                        isActive
                          ? 'bg-[#111111] text-white'
                          : 'text-[#444444] hover:text-[#111111]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Motion Control */}
            <div className="mt-4 flex items-center justify-between border-t border-black/10 pt-3.5">
              <div>
                <div className="text-xs font-semibold text-[#111111]">Calm Motion</div>
                <div className="text-[10.5px] text-[#555555]">Minimize ambient animations</div>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={theme.calmMotion}
                onClick={() => onChange({ ...theme, calmMotion: !theme.calmMotion })}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors ${
                  theme.calmMotion ? 'bg-[#111111]' : 'bg-black/20'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    theme.calmMotion ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
