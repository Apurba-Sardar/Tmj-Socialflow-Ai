'use client';

import { useCallback, useEffect, useState } from 'react';

// Must match the key read by ThemeScript on page load.
export const THEME_STORAGE_KEY = 'socialflow-theme';

export function useTheme(): { isDark: boolean; toggle: () => void } {
  const [isDark, setIsDark] = useState(true);

  useEffect(() => {
    setIsDark(document.documentElement.classList.contains('dark'));
  }, []);

  const toggle = useCallback(() => {
    const next = !document.documentElement.classList.contains('dark');

    document.documentElement.classList.toggle('dark', next);
    document.documentElement.style.colorScheme = next ? 'dark' : 'light';

    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next ? 'dark' : 'light');
    } catch {
      // Storage can be unavailable (private mode); the class still switches.
    }

    setIsDark(next);
  }, []);

  return { isDark, toggle };
}
