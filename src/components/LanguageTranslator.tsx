import { AnimatePresence, motion } from 'motion/react';
import { Check, Globe, Languages, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';

export interface LanguageOption {
  code: 'en' | 'bn' | 'hi' | 'ar' | 'es';
  shortLabel: string;
  nativeName: string;
  englishName: string;
  hint: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  {
    code: 'en',
    shortLabel: 'ENG',
    nativeName: 'English',
    englishName: 'English',
    hint: 'Original site language',
  },
  {
    code: 'bn',
    shortLabel: 'বাংলা',
    nativeName: 'বাংলা',
    englishName: 'Bangla',
    hint: 'বাংলায় পুরো সাইট দেখুন',
  },
  {
    code: 'hi',
    shortLabel: 'हिन्दी',
    nativeName: 'हिन्दी',
    englishName: 'Hindi',
    hint: 'हिन्दी में वेबसाइट देखें',
  },
  {
    code: 'ar',
    shortLabel: 'عربي',
    nativeName: 'العربية',
    englishName: 'Arabic',
    hint: 'تصفح الموقع باللغة العربية',
  },
  {
    code: 'es',
    shortLabel: 'ESP',
    nativeName: 'Español',
    englishName: 'Spanish',
    hint: 'Ver el sitio en español',
  },
];

const LANG_STORAGE_KEY = 'tectonic-lang-v1';

declare global {
  interface Window {
    googleTranslateElementInit?: () => void;
    google?: {
      translate?: {
        TranslateElement?: new (
          options: {
            pageLanguage: string;
            includedLanguages?: string;
            autoDisplay?: boolean;
          },
          containerId: string,
        ) => unknown;
      };
    };
  }
}

function setGoogTransCookie(lang: string): void {
  if (typeof document === 'undefined') return;
  const host = window.location.hostname;
  if (lang === 'en') {
    document.cookie = 'googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
    document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=${host};`;
    document.cookie = `googtrans=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/; domain=.${host};`;
    return;
  }
  const value = `/en/${lang}`;
  document.cookie = `googtrans=${value}; path=/;`;
  document.cookie = `googtrans=${value}; path=/; domain=${host};`;
}

function readSavedLanguage(): LanguageOption['code'] {
  if (typeof window === 'undefined') return 'en';
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved && LANGUAGE_OPTIONS.some((o) => o.code === saved)) {
      return saved as LanguageOption['code'];
    }
  } catch {
    // Ignore storage errors
  }
  return 'en';
}

export function useGoogleSiteTranslator() {
  const [activeLang, setActiveLang] = useState<LanguageOption['code']>(readSavedLanguage);
  const [isTranslating, setIsTranslating] = useState(false);
  const [isCardOpen, setIsCardOpen] = useState(false);
  const scriptLoadedRef = useRef(false);

  const ensureGoogleTranslateScript = useCallback(() => {
    if (typeof window === 'undefined') return;
    if (window.google?.translate?.TranslateElement) return;
    if (scriptLoadedRef.current || document.getElementById('tectonic-google-translate-script')) {
      return;
    }

    scriptLoadedRef.current = true;
    window.googleTranslateElementInit = () => {
      if (!window.google?.translate?.TranslateElement) return;
      const el = document.getElementById('google_translate_element');
      if (!el || el.childElementCount > 0) return;
      new window.google.translate.TranslateElement(
        {
          pageLanguage: 'en',
          includedLanguages: 'en,bn,hi,ar,es',
          autoDisplay: false,
        },
        'google_translate_element',
      );
    };

    const script = document.createElement('script');
    script.id = 'tectonic-google-translate-script';
    script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
    script.async = true;
    document.body.appendChild(script);
  }, []);

  const triggerComboLanguage = useCallback(
    (lang: LanguageOption['code'], attempt = 0) => {
      const combo = document.querySelector<HTMLSelectElement>('select.goog-te-combo');
      if (combo) {
        combo.value = lang;
        combo.dispatchEvent(new Event('change', { bubbles: true }));
        setIsTranslating(false);
        return;
      }
      if (attempt < 20) {
        window.setTimeout(() => triggerComboLanguage(lang, attempt + 1), 150);
      } else {
        setIsTranslating(false);
      }
    },
    [],
  );

  // If user previously picked a non-English language, load Google Translate quietly after mount
  useEffect(() => {
    if (activeLang !== 'en') {
      setGoogTransCookie(activeLang);
      ensureGoogleTranslateScript();
      triggerComboLanguage(activeLang);
    }
  }, [activeLang, ensureGoogleTranslateScript, triggerComboLanguage]);

  const selectLanguage = useCallback(
    (lang: LanguageOption['code']) => {
      setActiveLang(lang);
      setIsCardOpen(false);
      try {
        localStorage.setItem(LANG_STORAGE_KEY, lang);
      } catch {
        // Ignore storage errors
      }

      if (lang === 'en') {
        setGoogTransCookie('en');
        const combo = document.querySelector<HTMLSelectElement>('select.goog-te-combo');
        if (combo) {
          combo.value = 'en';
          combo.dispatchEvent(new Event('change', { bubbles: true }));
          // Also restore via Google banner reset if present
          const restoreBtn = document.querySelector<HTMLButtonElement>(
            '.goog-te-banner-frame, iframe.skiptranslate',
          );
          if (restoreBtn) {
            window.location.reload();
          }
        }
        return;
      }

      setIsTranslating(true);
      setGoogTransCookie(lang);
      ensureGoogleTranslateScript();
      triggerComboLanguage(lang);
    },
    [ensureGoogleTranslateScript, triggerComboLanguage],
  );

  const activeOption =
    LANGUAGE_OPTIONS.find((item) => item.code === activeLang) ?? LANGUAGE_OPTIONS[0];

  return {
    activeLang,
    activeOption,
    isTranslating,
    isCardOpen,
    setIsCardOpen,
    selectLanguage,
    ensureGoogleTranslateScript,
  };
}

export function HeaderLanguagePill({
  activeOption,
  isOpen,
  onClick,
}: {
  activeOption: LanguageOption;
  isOpen: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="Change site language"
      aria-expanded={isOpen}
      title="Translate page (Bangla, English, Hindi, Arabic, Spanish)"
      className="notranslate inline-flex items-center gap-1.5 rounded-full border border-[var(--tc-border)] bg-[var(--tc-card)] px-2.5 py-1.5 text-[11px] font-semibold text-[var(--tc-ink)] transition-colors hover:border-[var(--tc-accent)] hover:text-[var(--tc-accent)] whitespace-nowrap shrink-0 cursor-pointer"
    >
      <Globe className="h-3.5 w-3.5 text-[var(--tc-accent)]" aria-hidden="true" />
      <span>{activeOption.shortLabel === 'ENG' ? 'EN / বাং' : activeOption.shortLabel}</span>
    </button>
  );
}

export function FloatingLanguageTranslator({
  activeLang,
  activeOption,
  isTranslating,
  isCardOpen,
  setIsCardOpen,
  onSelectLanguage,
  onPrepare,
}: {
  activeLang: LanguageOption['code'];
  activeOption: LanguageOption;
  isTranslating: boolean;
  isCardOpen: boolean;
  setIsCardOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
  onSelectLanguage: (lang: LanguageOption['code']) => void;
  onPrepare: () => void;
}) {
  return (
    <>
      {/* Hidden mount node for Google Translate Element */}
      <div id="google_translate_element" className="hidden" aria-hidden="true" />

      <div className="notranslate fixed right-4 bottom-4 z-50 flex flex-col items-end gap-2.5 sm:right-6 sm:bottom-6">
        <AnimatePresence>
          {isCardOpen && (
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.96 }}
              transition={{ duration: 0.18, ease: 'easeOut' }}
              role="dialog"
              aria-label="Choose language"
              className="w-[290px] overflow-hidden rounded-2xl border border-[var(--tc-border)] bg-[var(--tc-card)] p-3 shadow-2xl backdrop-blur-xl sm:w-[310px]"
            >
              <div className="mb-2.5 flex items-center justify-between border-b border-[var(--tc-border)] pb-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[var(--tc-accent)]/15 text-[var(--tc-accent)]">
                    <Languages className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold text-[var(--tc-ink)]">
                      Language
                    </p>
                    <p className="text-[10px] text-[var(--tc-muted)]">
                      Choose your preferred language
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsCardOpen(false)}
                  aria-label="Close language selector"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-full text-[var(--tc-muted)] transition-colors hover:bg-[var(--tc-bg)] hover:text-[var(--tc-ink)] cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 gap-1.5">
                {LANGUAGE_OPTIONS.map((option) => {
                  const isActive = activeLang === option.code;
                  return (
                    <button
                      key={option.code}
                      type="button"
                      onClick={() => onSelectLanguage(option.code)}
                      className={`flex items-center justify-between rounded-xl border px-3 py-2 text-left transition-all cursor-pointer ${
                        isActive
                          ? 'border-[var(--tc-accent)] bg-[var(--tc-accent)]/10'
                          : 'border-transparent bg-[var(--tc-bg)]/60 hover:border-[var(--tc-border)] hover:bg-[var(--tc-bg)]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`inline-flex min-w-[44px] items-center justify-center rounded-lg px-2 py-1 font-mono text-[10px] font-bold ${
                            isActive
                              ? 'bg-[var(--tc-accent)] text-white'
                              : 'bg-[var(--tc-card)] text-[var(--tc-ink)] border border-[var(--tc-border)]'
                          }`}
                        >
                          {option.shortLabel}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[var(--tc-ink)]">
                            {option.nativeName}
                            {option.nativeName !== option.englishName && (
                              <span className="ml-1.5 font-normal text-[11px] text-[var(--tc-muted)]">
                                ({option.englishName})
                              </span>
                            )}
                          </p>
                          <p className="truncate text-[10px] text-[var(--tc-muted)]">
                            {option.hint}
                          </p>
                        </div>
                      </div>
                      {isActive && (
                        <Check
                          className="h-4 w-4 shrink-0 text-[var(--tc-accent)]"
                          aria-hidden="true"
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <button
          type="button"
          onMouseEnter={onPrepare}
          onFocus={onPrepare}
          onClick={() => {
            onPrepare();
            setIsCardOpen((prev) => !prev);
          }}
          aria-label="Open language translator"
          aria-expanded={isCardOpen}
          className="inline-flex items-center gap-2 rounded-full border border-[var(--tc-border)] bg-[var(--tc-ink)] px-3.5 py-2.5 text-xs font-semibold text-[var(--tc-bg)] shadow-lg transition-all hover:scale-[1.03] hover:bg-[var(--tc-accent)] hover:text-white cursor-pointer"
        >
          <Globe className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{isTranslating ? 'Translating...' : activeOption.shortLabel}</span>
        </button>
      </div>
    </>
  );
}
