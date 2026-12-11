import { Injectable } from '@angular/core';

export type ThemeMode = 'light' | 'dark';

const STORAGE_KEY = 'hdlh-theme';

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private currentTheme: ThemeMode = 'light';

  constructor() {
    this.initTheme();
  }

  private initTheme(): void {
    let saved: string | null = null;
    try {
      saved = localStorage.getItem(STORAGE_KEY);
    } catch {
      saved = null;
    }

    if (saved === 'dark' || saved === 'light') {
      this.applyTheme(saved, false);
      return;
    }

    const prefersDark =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-color-scheme: dark)').matches;

    this.applyTheme(prefersDark ? 'dark' : 'light', false);
  }

  get theme(): ThemeMode {
    return this.currentTheme;
  }

  isDark(): boolean {
    return this.currentTheme === 'dark';
  }

  toggleTheme(): void {
    this.setTheme(this.currentTheme === 'dark' ? 'light' : 'dark');
  }

  setTheme(mode: ThemeMode): void {
    this.applyTheme(mode, true);
  }

  private applyTheme(mode: ThemeMode, persist: boolean): void {
    this.currentTheme = mode;
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', mode);
      document.documentElement.style.colorScheme = mode;
    }
    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, mode);
      } catch {
        // Ignorar errores de almacenamiento privado
      }
    }
  }
}
