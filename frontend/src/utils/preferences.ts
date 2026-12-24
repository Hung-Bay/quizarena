export type AppFont =
  | 'Quicksand'
  | 'Nunito'
  | 'Be Vietnam Pro'
  | 'Comic Sans MS'
  | 'Harrington';

export type AppLanguage = 'vi' | 'en';

export const FONT_OPTIONS: { value: AppFont; label: string; note?: string; cssFamily: string }[] = [
  { value: 'Quicksand', label: 'Quicksand (Mặc định)', cssFamily: "'Quicksand', sans-serif" },
  { value: 'Nunito', label: 'Nunito', cssFamily: "'Nunito', sans-serif" },
  { value: 'Be Vietnam Pro', label: 'Be Vietnam Pro', cssFamily: "'Be Vietnam Pro', sans-serif" },
  {
    value: 'Comic Sans MS',
    label: 'Comic Sans MS',
    note: '(work well with English)',
    cssFamily: "'Comic Sans MS', 'Comic Sans', cursive",
  },
  {
    value: 'Harrington',
    label: 'Harrington',
    note: '(work well with English)',
    cssFamily: "'Harrington', serif",
  },
];

export const FONT_STORAGE_KEY = 'quizarena_font';
export const LANG_STORAGE_KEY = 'quizarena_lang';

export function getSavedFont(): AppFont {
  const saved = localStorage.getItem(FONT_STORAGE_KEY) as AppFont | null;
  if (saved && FONT_OPTIONS.some((f) => f.value === saved)) return saved;
  return 'Quicksand';
}

export function applyFont(font: AppFont): void {
  const opt = FONT_OPTIONS.find((f) => f.value === font) || FONT_OPTIONS[0];
  document.documentElement.style.setProperty('--app-font', opt.cssFamily);
  document.body.style.fontFamily = opt.cssFamily;
  localStorage.setItem(FONT_STORAGE_KEY, opt.value);
}

export function getSavedLanguage(): AppLanguage {
  const saved = localStorage.getItem(LANG_STORAGE_KEY);
  return saved === 'en' ? 'en' : 'vi';
}

import { applyAutoTranslate } from './i18n';

export function applyLanguage(lang: AppLanguage): void {
  document.documentElement.lang = lang;
  localStorage.setItem(LANG_STORAGE_KEY, lang);
  applyAutoTranslate(lang);
}
