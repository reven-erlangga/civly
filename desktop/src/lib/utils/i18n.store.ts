import { writable, derived } from "svelte/store";
import en from "$lib/locales/en.json";
import id from "$lib/locales/id.json";

const locales: Record<string, Record<string, string>> = { en, id };

const initialLang =
  typeof window !== "undefined"
    ? localStorage.getItem("pref_language") || "id"
    : "id";

export const currentLocale = writable<string>(initialLang);

export function setLanguage(lang: string) {
  currentLocale.set(lang);
  if (typeof window !== "undefined") {
    localStorage.setItem("pref_language", lang);
  }
}

export const t = derived(currentLocale, ($locale) => {
  return (key: string, params?: Record<string, string>): string => {
    const dict = locales[$locale];
    let text = dict?.[key] ?? key;
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        text = text.replace(`{{${k}}}`, v);
      }
    }
    return text;
  };
});
