export interface AppSettings {
  backendBaseUrl: string;
  teamCode: string;
  autoAdvanceSeconds: number;
  autoAdvanceLoop: boolean;
  applyToCuelist: boolean;
  setSongBackground: boolean;
  overwrite: boolean;
}

export interface PresetIdentity {
  brandId?: string;
  userId?: string;
}

const STORAGE_KEY = "worshiptools_publisher_settings_v2";
const DYNAMIC_STORAGE_KEY = "worshiptools_publisher_dynamic_v1";

type DynamicValuesMap = Record<string, Record<string, string | number | boolean>>;

let dynamicMemoryFallback: DynamicValuesMap = {};

const DEFAULT_SETTINGS: AppSettings = {
  backendBaseUrl: "",
  teamCode: "",
  autoAdvanceSeconds: 8,
  autoAdvanceLoop: true,
  applyToCuelist: true,
  setSongBackground: true,
  overwrite: true,
};

export const TEAM_PRESET_SETTINGS: AppSettings = {
  backendBaseUrl: (__TEAM_PRESET_GATEWAY_URL__ || "").trim().replace(/\/+$/, ""),
  teamCode: "",
  autoAdvanceSeconds: 8,
  autoAdvanceLoop: true,
  applyToCuelist: true,
  setSongBackground: true,
  overwrite: true,
};

let memoryFallback: AppSettings = { ...DEFAULT_SETTINGS };

export function isPresetTeamMember(identity?: PresetIdentity | null): boolean {
  if (!identity) return false;
  const brandId = (identity.brandId || "").trim();
  const userId = (identity.userId || "").trim();
  if (brandId && __TEAM_PRESET_BRAND_IDS__.includes(brandId)) {
    return true;
  }
  if (userId && __TEAM_PRESET_USER_IDS__.includes(userId)) {
    return true;
  }
  return false;
}

export function loadSettings(identity?: PresetIdentity | null): AppSettings {
  const base = isPresetTeamMember(identity) ? TEAM_PRESET_SETTINGS : DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...base };
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      backendBaseUrl:
        typeof parsed.backendBaseUrl === "string" && parsed.backendBaseUrl.trim()
          ? parsed.backendBaseUrl.trim().replace(/\/+$/, "")
          : base.backendBaseUrl,
      teamCode: typeof parsed.teamCode === "string" ? parsed.teamCode : base.teamCode,
      autoAdvanceSeconds:
        typeof parsed.autoAdvanceSeconds === "number" && Number.isFinite(parsed.autoAdvanceSeconds)
          ? Math.max(0, Math.min(120, Math.round(parsed.autoAdvanceSeconds)))
          : base.autoAdvanceSeconds,
      autoAdvanceLoop:
        typeof parsed.autoAdvanceLoop === "boolean" ? parsed.autoAdvanceLoop : base.autoAdvanceLoop,
      applyToCuelist:
        typeof parsed.applyToCuelist === "boolean" ? parsed.applyToCuelist : base.applyToCuelist,
      setSongBackground:
        typeof parsed.setSongBackground === "boolean"
          ? parsed.setSongBackground
          : base.setSongBackground,
      overwrite: typeof parsed.overwrite === "boolean" ? parsed.overwrite : base.overwrite,
    };
  } catch {
    return { ...base, ...memoryFallback, backendBaseUrl: memoryFallback.backendBaseUrl || base.backendBaseUrl };
  }
}

export function saveSettings(next: AppSettings): AppSettings {
  const normalized: AppSettings = {
    ...next,
    backendBaseUrl: (next.backendBaseUrl || "").trim().replace(/\/+$/, ""),
    autoAdvanceSeconds: Math.max(0, Math.min(120, Math.round(next.autoAdvanceSeconds || 0))),
  };
  memoryFallback = { ...normalized };
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // Ignore storage quota or sandbox restrictions.
  }
  return normalized;
}

export function loadDynamicFieldValues(
  gatewayUrl: string,
): Record<string, string | number | boolean> {
  const key = (gatewayUrl || "").trim().replace(/\/+$/, "");
  if (!key) return {};
  try {
    const raw = window.localStorage.getItem(DYNAMIC_STORAGE_KEY);
    if (!raw) return { ...(dynamicMemoryFallback[key] || {}) };
    const map = JSON.parse(raw) as DynamicValuesMap;
    const entry = map && typeof map === "object" ? map[key] : undefined;
    if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
      return {};
    }
    const clean: Record<string, string | number | boolean> = {};
    for (const [k, v] of Object.entries(entry)) {
      if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") {
        clean[k] = v;
      }
    }
    return clean;
  } catch {
    return { ...(dynamicMemoryFallback[key] || {}) };
  }
}

export function saveDynamicFieldValues(
  gatewayUrl: string,
  values: Record<string, string | number | boolean>,
): void {
  const key = (gatewayUrl || "").trim().replace(/\/+$/, "");
  if (!key) return;
  const clean: Record<string, string | number | boolean> = {};
  for (const [k, v] of Object.entries(values)) {
    if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") {
      clean[k] = v;
    }
  }
  dynamicMemoryFallback = { ...dynamicMemoryFallback, [key]: clean };
  try {
    const raw = window.localStorage.getItem(DYNAMIC_STORAGE_KEY);
    const map: DynamicValuesMap = raw ? (JSON.parse(raw) as DynamicValuesMap) : {};
    const next: DynamicValuesMap =
      map && typeof map === "object" && !Array.isArray(map) ? { ...map, [key]: clean } : { [key]: clean };
    window.localStorage.setItem(DYNAMIC_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or sandbox restrictions.
  }
}

export function clearDynamicFieldValues(): void {
  dynamicMemoryFallback = {};
  try {
    window.localStorage.removeItem(DYNAMIC_STORAGE_KEY);
  } catch {
    // Ignore storage quota or sandbox restrictions.
  }
}

export function resetSettings(): AppSettings {
  const defaults = { ...DEFAULT_SETTINGS };
  memoryFallback = defaults;
  clearDynamicFieldValues();
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore storage quota or sandbox restrictions.
  }
  return { ...defaults };
}
