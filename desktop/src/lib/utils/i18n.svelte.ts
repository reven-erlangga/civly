import en from "$lib/locales/en.json";
import id from "$lib/locales/id.json";

const locales: Record<string, Record<string, string>> = { en, id };

const initialLang =
  typeof window !== "undefined"
    ? localStorage.getItem("pref_language") || "id"
    : "id";

let _currentLocale = $state(initialLang);

export function getCurrentLocale(): string {
  return _currentLocale;
}

/** BCP-47 tag untuk Intl (tanggal/angka) mengikuti locale aktif. */
export function getLocaleTag(): string {
  return _currentLocale === "en" ? "en-US" : "id-ID";
}

export function setLanguage(lang: string) {
  _currentLocale = lang;
  if (typeof window !== "undefined") {
    localStorage.setItem("pref_language", lang);
  }
}

export function t(key: string, params?: Record<string, string>): string {
  // Access _currentLocale to establish reactivity in Svelte 5
  const locale = _currentLocale;
  const dict = locales[locale];
  let text = dict?.[key] ?? key;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      text = text.replace(`{{${k}}}`, v);
    }
  }
  return text;
}
