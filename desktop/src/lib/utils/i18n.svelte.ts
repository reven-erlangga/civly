import id from "$lib/locales/id.json";

type Dict = Record<string, string>;

// Locale aktif dimuat sinkron; locale lain di-load malas agar bundle awal
// hanya membayar satu bahasa (penting untuk PC low-spec).
const dicts: Record<string, Dict> = { id };

const initialLang =
  typeof window !== "undefined"
    ? localStorage.getItem("pref_language") || "id"
    : "id";

if (initialLang === "en") {
  dicts.en = (await import("$lib/locales/en.json")).default;
}

let _currentLocale = $state(initialLang);

export function getCurrentLocale(): string {
  return _currentLocale;
}

/** BCP-47 tag untuk Intl (tanggal/angka) mengikuti locale aktif. */
export function getLocaleTag(): string {
  return _currentLocale === "en" ? "en-US" : "id-ID";
}

export async function setLanguage(lang: string): Promise<void> {
  if (lang === "en" && !dicts.en) {
    dicts.en = (await import("$lib/locales/en.json")).default;
  }
  _currentLocale = lang;
  if (typeof window !== "undefined") {
    localStorage.setItem("pref_language", lang);
  }
}

export function t(key: string, params?: Record<string, string>): string {
  // Access _currentLocale to establish reactivity in Svelte 5
  const locale = _currentLocale;
  const dict = dicts[locale];
  let text = dict?.[key] ?? key;
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      text = text.replace(`{{${k}}}`, v);
    }
  }
  return text;
}
