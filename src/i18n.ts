import { useCallback, useMemo } from "react";
import { useIntl, type MessageDescriptor } from "react-intl";
import { MESSAGES_DE } from "./messages.de";

export type Locale = "de" | "en";

export type MessageValues = Record<string, string | number | boolean | Date | null | undefined>;

export function isPseudolocaleActive(): boolean {
  if (typeof document === "undefined") return false;
  const docLang = (document.documentElement?.lang || "").trim().toLowerCase();
  return docLang === "en-xa" || docLang === "en-xb";
}

export function resolveLocale(intlLocale?: string, hasPlatformMessages = false): Locale {
  if (isPseudolocaleActive()) {
    return "en";
  }

  const normIntl = (intlLocale || "").trim().toLowerCase();
  if (normIntl.startsWith("de")) {
    return "de";
  }
  if (hasPlatformMessages && normIntl) {
    return "en";
  }

  const docLang = (typeof document !== "undefined" ? document.documentElement?.lang || "" : "")
    .trim()
    .toLowerCase();
  if (docLang.startsWith("de")) {
    return "de";
  }

  const navLang = (
    typeof navigator !== "undefined"
      ? navigator.language || navigator.languages?.[0] || ""
      : ""
  )
    .trim()
    .toLowerCase();
  if (
    !hasPlatformMessages &&
    (docLang === "" || docLang === "en") &&
    (normIntl === "" || normIntl === "en") &&
    navLang.startsWith("de")
  ) {
    return "de";
  }

  return "en";
}

export function detectLocale(): Locale {
  return resolveLocale();
}

export function useAppMessages() {
  const intl = useIntl();
  const hasPlatformMessages = Boolean(intl.messages && Object.keys(intl.messages).length > 0);
  const locale = useMemo(
    () => resolveLocale(intl.locale, hasPlatformMessages),
    [intl.locale, hasPlatformMessages],
  );

  const formatMessage = useCallback(
    (descriptor: MessageDescriptor, values?: MessageValues): string => {
      const id = typeof descriptor.id === "string" ? descriptor.id : "";
      if (
        !intl.messages?.[id] &&
        locale === "de" &&
        id &&
        Object.prototype.hasOwnProperty.call(MESSAGES_DE, id)
      ) {
        return intl.formatMessage({ ...descriptor, defaultMessage: MESSAGES_DE[id] }, values);
      }
      return intl.formatMessage(descriptor, values);
    },
    [intl, locale],
  );

  return { intl, locale, formatMessage };
}
