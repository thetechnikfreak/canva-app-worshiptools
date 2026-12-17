export type Locale = "de" | "en";

export function resolveLocale(intlLocale?: string): Locale {
  const candidate = (intlLocale || (typeof navigator !== "undefined" ? navigator.language : "") || "")
    .trim()
    .toLowerCase();
  if (candidate.startsWith("de")) {
    return "de";
  }
  return "en";
}

export function detectLocale(): Locale {
  return resolveLocale();
}
