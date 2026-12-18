import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { THEME_STORAGE_KEY, useTheme } from './use-theme';

describe('useTheme', () => {
  beforeEach(() => {
    document.documentElement.className = '';
    window.localStorage.clear();
  });

  it('uses the key ThemeScript reads', () => {
    expect(THEME_STORAGE_KEY).toBe('socialflow-theme');
  });

  it('reports the theme already applied to the document', () => {
    document.documentElement.classList.add('dark');
    const { result } = renderHook(() => useTheme());

    expect(result.current.isDark).toBe(true);
  });

  it('toggles the class, the colour scheme and the stored value', () => {
    document.documentElement.classList.add('dark');
    const { result } = renderHook(() => useTheme());

    act(() => {
      result.current.toggle();
    });

    expect(result.current.isDark).toBe(false);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(document.documentElement.style.colorScheme).toBe('light');
    expect(window.localStorage.getItem('socialflow-theme')).toBe('light');

    act(() => {
      result.current.toggle();
    });

    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(window.localStorage.getItem('socialflow-theme')).toBe('dark');
  });
});
