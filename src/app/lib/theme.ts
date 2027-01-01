import * as React from 'react';
import { enableGlass, disableGlass } from './glass';

export type ThemeName = 'default' | 'glass';
export type ModeName = 'light' | 'dark';
export interface Settings { theme: ThemeName; mode: ModeName }

const KEY = 'aniweb-settings';
let state: Settings = { theme: 'default', mode: 'light' };
const listeners = new Set<() => void>();

try {
  const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
  if (saved && (saved.theme === 'glass' || saved.theme === 'default')) state.theme = saved.theme;
  if (saved && (saved.mode === 'dark' || saved.mode === 'light')) state.mode = saved.mode;
} catch { /* first visit */ }

export function applySettings() {
  const root = document.documentElement;
  root.dataset.theme = state.theme;
  root.dataset.mode = state.mode;
  root.classList.toggle('dark', state.mode === 'dark');   // the template's own `dark:` variants
  root.style.colorScheme = state.mode;
  if (state.theme === 'glass') enableGlass(); else disableGlass();
}

export function setSettings(patch: Partial<Settings>) {
  state = { ...state, ...patch };
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* private mode */ }
  applySettings();
  listeners.forEach((l) => l());
}

export function useSettings(): Settings {
  return React.useSyncExternalStore(
    (cb) => { listeners.add(cb); return () => listeners.delete(cb); },
    () => state,
  );
}
