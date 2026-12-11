import { ISO_3166_ALPHA2 } from "@lifecost/contracts";
import type { Language } from "./i18n";

export interface CountryOption {
  code: string;
  name: string;
}

/** Localised country name from an ISO 3166-1 alpha-2 code. */
export function countryName(code: string, lang: Language): string {
  try {
    const names = new Intl.DisplayNames([lang], { type: "region" });
    return names.of(code) ?? code;
  } catch {
    return code;
  }
}

/** Every ISO country, named in the user's language and sorted by that name. */
export function countryOptions(lang: Language): CountryOption[] {
  return ISO_3166_ALPHA2.map((code) => ({
    code,
    name: countryName(code, lang),
  })).sort((a, b) => a.name.localeCompare(b.name, lang));
}
