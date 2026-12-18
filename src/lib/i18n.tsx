"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Locale = "en" | "fil";
export type ThemeMode = "light" | "dark";

const DICTIONARY = {
  en: {
    brandSub: "Baybayin Cove Resort",
    location: "Sitio Dalampasigan, Brgy. Look",
    heroEyebrow: "AVEN · Coastal Workforce Ledger",
    heroCtaPrimary: "Open AVEN Operations",
    heroCtaSecondary: "Try Mobile Clock-In",
    shiftsTodayLabel: "Shifts clocked in today",
    navStory: "The Dive",
    navDay: "A Day at the Cove",
    navImpact: "Community",
    navPricing: "Pricing",
    navFaq: "FAQ",
    navContact: "Contact",
    navSignIn: "Sign in",
    clockedInGreeting: "You're on duty.",
    seeYouAtShift: "See you at shift.",
    noOneLeftBehind: "No worker left behind.",
    slideToClockIn: "Slide to clock in",
    slideToClockOut: "Slide to clock out",
    rebalanceCta: "Rebalance shifts",
  },
  fil: {
    brandSub: "Baybayin Cove Resort",
    location: "Sitio Dalampasigan, Brgy. Look",
    heroEyebrow: "AVEN · Talaan ng Lakas-Paggawa",
    heroCtaPrimary: "Buksan ang AVEN Operations",
    heroCtaSecondary: "Subukan ang Mobile Clock-In",
    shiftsTodayLabel: "Mga shift na naka-clock in ngayon",
    navStory: "Ang Lalim",
    navDay: "Isang Araw sa Cove",
    navImpact: "Komunidad",
    navPricing: "Presyo",
    navFaq: "Tanong",
    navContact: "Kontak",
    navSignIn: "Mag-sign in",
    clockedInGreeting: "Naka-duty ka na!",
    seeYouAtShift: "Kita-kits sa shift.",
    noOneLeftBehind: "Walang naiiwan.",
    slideToClockIn: "I-slide para mag-duty",
    slideToClockOut: "I-slide para mag-out",
    rebalanceCta: "Ibalanse ang mga shift",
  },
} as const;

type CopyMap = (typeof DICTIONARY)[Locale];

interface PreferencesContextValue {
  locale: Locale;
  setLocale: (next: Locale) => void;
  toggleLocale: () => void;
  t: CopyMap;
  theme: ThemeMode;
  setTheme: (next: ThemeMode) => void;
  toggleTheme: () => void;
  maskMode: boolean;
  setMaskMode: (next: boolean) => void;
  toggleMaskMode: () => void;
}

const PreferencesContext = createContext<PreferencesContextValue>({
  locale: "en",
  setLocale: () => {},
  toggleLocale: () => {},
  t: DICTIONARY.en,
  theme: "light",
  setTheme: () => {},
  toggleTheme: () => {},
  maskMode: false,
  setMaskMode: () => {},
  toggleMaskMode: () => {},
});

export function usePreferences() {
  return useContext(PreferencesContext);
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("en");
  const [theme, setThemeState] = useState<ThemeMode>("light");
  const [maskMode, setMaskModeState] = useState<boolean>(false);

  useEffect(() => {
    try {
      const savedLocale = localStorage.getItem("aven-locale");
      if (savedLocale === "en" || savedLocale === "fil") setLocaleState(savedLocale);
      const savedTheme = localStorage.getItem("aven-theme");
      if (savedTheme === "dark" || savedTheme === "light") {
        setThemeState(savedTheme);
        document.documentElement.dataset.theme = savedTheme;
      } else {
        document.documentElement.dataset.theme = "light";
      }
      const savedMask = localStorage.getItem("aven-mask");
      if (savedMask === "on") {
        setMaskModeState(true);
        document.documentElement.dataset.mask = "on";
      }
    } catch {
      document.documentElement.dataset.theme = "light";
    }
  }, []);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    try {
      localStorage.setItem("aven-locale", next);
    } catch {}
  }, []);

  const toggleLocale = useCallback(() => {
    setLocaleState((prev) => {
      const next = prev === "en" ? "fil" : "en";
      try {
        localStorage.setItem("aven-locale", next);
      } catch {}
      return next;
    });
  }, []);

  const setTheme = useCallback((next: ThemeMode) => {
    setThemeState(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("aven-theme", next);
    } catch {}
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next = prev === "light" ? "dark" : "light";
      document.documentElement.dataset.theme = next;
      try {
        localStorage.setItem("aven-theme", next);
      } catch {}
      return next;
    });
  }, []);

  const setMaskMode = useCallback((next: boolean) => {
    setMaskModeState(next);
    if (next) {
      document.documentElement.dataset.mask = "on";
    } else {
      delete document.documentElement.dataset.mask;
    }
    try {
      localStorage.setItem("aven-mask", next ? "on" : "off");
    } catch {}
  }, []);

  const toggleMaskMode = useCallback(() => {
    setMaskModeState((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.dataset.mask = "on";
      } else {
        delete document.documentElement.dataset.mask;
      }
      try {
        localStorage.setItem("aven-mask", next ? "on" : "off");
      } catch {}
      return next;
    });
  }, []);

  const value = useMemo<PreferencesContextValue>(
    () => ({
      locale,
      setLocale,
      toggleLocale,
      t: DICTIONARY[locale],
      theme,
      setTheme,
      toggleTheme,
      maskMode,
      setMaskMode,
      toggleMaskMode,
    }),
    [locale, setLocale, toggleLocale, theme, setTheme, toggleTheme, maskMode, setMaskMode, toggleMaskMode],
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}
