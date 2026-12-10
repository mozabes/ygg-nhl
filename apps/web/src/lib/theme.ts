export type ThemeChoice = 'dark' | 'light' | 'system';

const KEY = 'ygg-nhl:theme';

/** Light (white and navy) unless the viewer picked otherwise. */
export const storedTheme = (): ThemeChoice => {
  const v = localStorage.getItem(KEY);
  return v === 'dark' || v === 'system' ? v : 'light';
};

const prefersDark = () => window.matchMedia('(prefers-color-scheme: dark)').matches;

export const isDark = (choice: ThemeChoice = storedTheme()) => choice === 'dark' || (choice === 'system' && prefersDark());

/** Puts the ygg-ui theme class on <html>. */
export function applyTheme(choice: ThemeChoice) {
  localStorage.setItem(KEY, choice);
  const dark = isDark(choice);
  const root = document.documentElement;
  root.classList.remove('ygg-theme-light', 'ygg-theme-dark');
  root.classList.add(dark ? 'ygg-theme-dark' : 'ygg-theme-light');
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#0e2347' : '#ffffff');
  window.dispatchEvent(new Event('ygg-nhl:theme'));
}

export function initTheme() {
  applyTheme(storedTheme());
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
    if (storedTheme() === 'system') applyTheme('system');
  });
}
