"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

const LANGUAGE_STORAGE_KEY = "sandy_pos_language";

type LanguageContextValue = {
  isEnglish: boolean;
  setIsEnglish: (isEnglish: boolean) => void;
  toggleLanguage: () => void;
};

const LanguageContext = createContext<LanguageContextValue | undefined>(
  undefined,
);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [isEnglish, setIsEnglishState] = useState(true);

  useEffect(() => {
    try {
      setIsEnglishState(
        window.localStorage.getItem(LANGUAGE_STORAGE_KEY) !== "zh",
      );
    } catch {
      setIsEnglishState(true);
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = isEnglish ? "en" : "zh-CN";
  }, [isEnglish]);

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key === LANGUAGE_STORAGE_KEY) {
        setIsEnglishState(event.newValue !== "zh");
      }
    };

    window.addEventListener("storage", handleStorage);
    return () => window.removeEventListener("storage", handleStorage);
  }, []);

  const setIsEnglish = useCallback((nextIsEnglish: boolean) => {
    setIsEnglishState(nextIsEnglish);

    try {
      window.localStorage.setItem(
        LANGUAGE_STORAGE_KEY,
        nextIsEnglish ? "en" : "zh",
      );
    } catch (error) {
      console.error("Failed to save language preference:", error);
    }
  }, []);

  const toggleLanguage = useCallback(() => {
    setIsEnglishState((current) => {
      const next = !current;

      try {
        window.localStorage.setItem(LANGUAGE_STORAGE_KEY, next ? "en" : "zh");
      } catch (error) {
        console.error("Failed to save language preference:", error);
      }

      return next;
    });
  }, []);

  const value = useMemo(
    () => ({ isEnglish, setIsEnglish, toggleLanguage }),
    [isEnglish, setIsEnglish, toggleLanguage],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);

  if (!context) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }

  return context;
}
