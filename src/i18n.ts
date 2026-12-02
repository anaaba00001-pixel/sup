import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import ar from './locales/ar.json';
import en from './locales/en.json';

export type AppLanguage = 'ar' | 'en';

const STORAGE_KEY = 'hail-trails.language';

function initialLanguage(): AppLanguage {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'ar' || saved === 'en') return saved;
  } catch {
    // Storage may be unavailable; Arabic remains the product default.
  }
  return 'ar';
}

function applyDocumentLanguage(language: string): void {
  const normalized: AppLanguage = language.startsWith('en') ? 'en' : 'ar';
  document.documentElement.lang = normalized;
  document.documentElement.dir = normalized === 'ar' ? 'rtl' : 'ltr';
  document.title = normalized === 'ar' ? 'مسارات حائل' : 'Hail Trails';
  try {
    window.localStorage.setItem(STORAGE_KEY, normalized);
  } catch {
    // The language still applies for the current session.
  }
}

void i18n.use(initReactI18next).init({
  resources: { ar: { translation: ar }, en: { translation: en } },
  lng: initialLanguage(),
  fallbackLng: 'ar',
  supportedLngs: ['ar', 'en'],
  interpolation: { escapeValue: false },
  returnNull: false,
});

applyDocumentLanguage(i18n.resolvedLanguage ?? i18n.language);
i18n.on('languageChanged', applyDocumentLanguage);

export function changeLanguage(language: AppLanguage): Promise<unknown> {
  return i18n.changeLanguage(language);
}

export default i18n;
