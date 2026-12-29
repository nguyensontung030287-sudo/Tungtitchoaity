import { useEffect } from 'react';
import { ThemeMode } from '../types';

export function applyThemeToDocument(theme: ThemeMode): void {
  const root = document.documentElement;
  if (theme === 'dark') {
    root.classList.add('dark');
  } else {
    root.classList.remove('dark');
  }
}

export function useThemeSync(theme: ThemeMode): void {
  useEffect(() => {
    applyThemeToDocument(theme);
  }, [theme]);
}
