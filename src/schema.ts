import type { Locale } from "./i18n";

export type LocalizedText = string | { de?: string; en?: string };

export interface GatewayFieldCondition {
  field: string;
  equals?: string | number | boolean;
  notEquals?: string | number | boolean;
  in?: Array<string | number | boolean>;
  truthy?: boolean;
  falsy?: boolean;
}

export interface GatewayFieldOption {
  value: string;
  label: LocalizedText;
  date_de?: string;
  name?: string;
}

export type GatewayFieldType =
  | "text"
  | "textarea"
  | "number"
  | "select"
  | "segmented"
  | "checkbox"
  | "switch"
  | "info";

export interface GatewayField {
  id: string;
  type: GatewayFieldType;
  label?: LocalizedText;
  description?: LocalizedText;
  placeholder?: LocalizedText;
  defaultValue?: string | number | boolean;
  options?: GatewayFieldOption[];
  optionsFrom?: "services" | "streams";
  emptyOptionLabel?: LocalizedText;
  autoFill?: "designTitle";
  autoMatch?: "date_or_title";
  min?: number;
  max?: number;
  step?: number;
  required?: boolean;
  persist?: boolean;
  tone?: "info" | "positive" | "warn" | "critical";
  section?: LocalizedText;
  showWhen?: GatewayFieldCondition | GatewayFieldCondition[];
}

export interface GatewayAction {
  id: string;
  label: LocalizedText;
  loadingLabel?: LocalizedText;
  endpoint: string;
  variant?: "primary" | "secondary";
  size?: "small" | "medium";
  includeDesignToken?: boolean;
  includeDesignTitle?: boolean;
  extraPayload?: Record<string, unknown>;
  requiresFields?: string[];
  showWhen?: GatewayFieldCondition | GatewayFieldCondition[];
  group?: "row";
}

export interface GatewayUiSchema {
  version: number;
  title?: LocalizedText;
  subtitle?: LocalizedText;
  fields: GatewayField[];
  actions: GatewayAction[];
}

export type DynamicFieldValues = Record<string, string | number | boolean>;

export interface OptionSourceService {
  id: string;
  name: string;
  date_de?: string;
  label: string;
}

export interface OptionSourceStream {
  id: string;
  title: string;
}

const VALID_FIELD_TYPES = new Set<GatewayFieldType>([
  "text",
  "textarea",
  "number",
  "select",
  "segmented",
  "checkbox",
  "switch",
  "info",
]);

const VALID_TONES = new Set<"info" | "positive" | "warn" | "critical">([
  "info",
  "positive",
  "warn",
  "critical",
]);

const MAX_FIELDS = 40;
const MAX_ACTIONS = 12;
const MAX_OPTIONS = 200;

function extractDateToken(text: string): string {
  const m = text.match(/\b(\d{2}\.\d{2}\.\d{4})\b/);
  if (m) return m[1];
  const iso = text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (iso) return `${iso[3]}.${iso[2]}.${iso[1]}`;
  return "";
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function normalizeLocalizedText(value: unknown): LocalizedText | undefined {
  if (typeof value === "string") {
    return value;
  }
  if (isPlainObject(value)) {
    const de = typeof value.de === "string" ? value.de : undefined;
    const en = typeof value.en === "string" ? value.en : undefined;
    if (de !== undefined || en !== undefined) {
      return { de, en };
    }
  }
  return undefined;
}

export function resolveLocalizedText(
  value: LocalizedText | undefined,
  locale: Locale,
): string {
  if (!value) return "";
  if (typeof value === "string") return value;
  if (locale === "de") return value.de || value.en || "";
  return value.en || value.de || "";
}

export function sanitizeRelativeEndpoint(
  raw: unknown,
  fallback = "/canva-action",
): string {
  if (typeof raw !== "string") return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  if (/[\s\u0000-\u001f\u007f]/.test(trimmed)) return fallback;
  if (trimmed.includes("://") || trimmed.startsWith("//") || trimmed.includes("..")) {
    return fallback;
  }
  const normalized = trimmed.startsWith("/") ? trimmed : `/${trimmed}`;
  if (normalized.startsWith("//") || normalized.includes("\\")) {
    return fallback;
  }
  return normalized;
}

export function sanitizeHttpsUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (!/^https:\/\/[^\s]+$/i.test(trimmed)) return null;
  return trimmed;
}

function normalizeCondition(raw: unknown): GatewayFieldCondition | null {
  if (!isPlainObject(raw)) return null;
  const field = typeof raw.field === "string" ? raw.field.trim() : "";
  if (!field) return null;
  const cond: GatewayFieldCondition = { field };
  if (
    typeof raw.equals === "string" ||
    typeof raw.equals === "number" ||
    typeof raw.equals === "boolean"
  ) {
    cond.equals = raw.equals;
  }
  if (
    typeof raw.notEquals === "string" ||
    typeof raw.notEquals === "number" ||
    typeof raw.notEquals === "boolean"
  ) {
    cond.notEquals = raw.notEquals;
  }
  if (Array.isArray(raw.in)) {
    cond.in = raw.in.filter(
      (item): item is string | number | boolean =>
        typeof item === "string" || typeof item === "number" || typeof item === "boolean",
    );
  }
  if (raw.truthy === true) cond.truthy = true;
  if (raw.falsy === true) cond.falsy = true;
  return cond;
}

function normalizeShowWhen(
  raw: unknown,
): GatewayFieldCondition | GatewayFieldCondition[] | undefined {
  if (Array.isArray(raw)) {
    const arr = raw.map(normalizeCondition).filter((c): c is GatewayFieldCondition => c !== null);
    return arr.length > 0 ? arr : undefined;
  }
  return normalizeCondition(raw) || undefined;
}

function normalizeOption(raw: unknown): GatewayFieldOption | null {
  if (!isPlainObject(raw)) return null;
  const value = raw.value !== undefined && raw.value !== null ? String(raw.value) : "";
  const label = normalizeLocalizedText(raw.label);
  if (label === undefined) return null;
  const opt: GatewayFieldOption = { value, label };
  if (typeof raw.date_de === "string") opt.date_de = raw.date_de;
  if (typeof raw.name === "string") opt.name = raw.name;
  return opt;
}

function normalizeField(raw: unknown): GatewayField | null {
  if (!isPlainObject(raw)) return null;
  const id = typeof raw.id === "string" ? raw.id.trim() : "";
  const type = typeof raw.type === "string" ? (raw.type.trim() as GatewayFieldType) : "";
  if (!id || !VALID_FIELD_TYPES.has(type as GatewayFieldType)) return null;

  const field: GatewayField = {
    id,
    type: type as GatewayFieldType,
  };

  const label = normalizeLocalizedText(raw.label);
  if (label !== undefined) field.label = label;

  const description = normalizeLocalizedText(raw.description);
  if (description !== undefined) field.description = description;

  const placeholder = normalizeLocalizedText(raw.placeholder);
  if (placeholder !== undefined) field.placeholder = placeholder;

  const emptyOptionLabel = normalizeLocalizedText(raw.emptyOptionLabel);
  if (emptyOptionLabel !== undefined) field.emptyOptionLabel = emptyOptionLabel;

  const section = normalizeLocalizedText(raw.section);
  if (section !== undefined) field.section = section;

  if (
    typeof raw.defaultValue === "string" ||
    typeof raw.defaultValue === "number" ||
    typeof raw.defaultValue === "boolean"
  ) {
    field.defaultValue = raw.defaultValue;
  }

  if (Array.isArray(raw.options)) {
    const opts = raw.options
      .slice(0, MAX_OPTIONS)
      .map(normalizeOption)
      .filter((o): o is GatewayFieldOption => o !== null);
    if (opts.length > 0) field.options = opts;
  }

  if (raw.optionsFrom === "services" || raw.optionsFrom === "streams") {
    field.optionsFrom = raw.optionsFrom;
  }
  if (raw.autoFill === "designTitle") field.autoFill = "designTitle";
  if (raw.autoMatch === "date_or_title") field.autoMatch = "date_or_title";
  if (typeof raw.min === "number" && Number.isFinite(raw.min)) field.min = raw.min;
  if (typeof raw.max === "number" && Number.isFinite(raw.max)) field.max = raw.max;
  if (typeof raw.step === "number" && Number.isFinite(raw.step) && raw.step > 0) {
    field.step = raw.step;
  }
  if (typeof raw.required === "boolean") field.required = raw.required;
  if (typeof raw.persist === "boolean") field.persist = raw.persist;
  if (typeof raw.tone === "string" && VALID_TONES.has(raw.tone as "info" | "positive" | "warn" | "critical")) {
    field.tone = raw.tone as "info" | "positive" | "warn" | "critical";
  }

  const showWhen = normalizeShowWhen(raw.showWhen);
  if (showWhen) field.showWhen = showWhen;

  return field;
}

function normalizeAction(raw: unknown): GatewayAction | null {
  if (!isPlainObject(raw)) return null;
  const id = typeof raw.id === "string" ? raw.id.trim() : "";
  const label = normalizeLocalizedText(raw.label);
  if (!id || label === undefined) return null;

  const action: GatewayAction = {
    id,
    label,
    endpoint: sanitizeRelativeEndpoint(raw.endpoint, "/canva-action"),
  };

  const loadingLabel = normalizeLocalizedText(raw.loadingLabel);
  if (loadingLabel !== undefined) action.loadingLabel = loadingLabel;

  if (raw.variant === "primary" || raw.variant === "secondary") {
    action.variant = raw.variant;
  }
  if (raw.size === "small" || raw.size === "medium") {
    action.size = raw.size;
  }
  if (typeof raw.includeDesignToken === "boolean") {
    action.includeDesignToken = raw.includeDesignToken;
  }
  if (typeof raw.includeDesignTitle === "boolean") {
    action.includeDesignTitle = raw.includeDesignTitle;
  }
  if (isPlainObject(raw.extraPayload)) {
    action.extraPayload = { ...raw.extraPayload };
  }
  if (Array.isArray(raw.requiresFields)) {
    action.requiresFields = raw.requiresFields
      .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
      .map((item) => item.trim());
  }
  if (raw.group === "row") action.group = "row";

  const showWhen = normalizeShowWhen(raw.showWhen);
  if (showWhen) action.showWhen = showWhen;

  return action;
}

export function normalizeUiSchema(raw: unknown): GatewayUiSchema | null {
  if (!isPlainObject(raw)) return null;
  const rawFields = Array.isArray(raw.fields) ? raw.fields : [];
  const rawActions = Array.isArray(raw.actions) ? raw.actions : [];

  const fields: GatewayField[] = [];
  const seenFieldIds = new Set<string>();
  for (const item of rawFields.slice(0, MAX_FIELDS)) {
    const f = normalizeField(item);
    if (f && !seenFieldIds.has(f.id)) {
      seenFieldIds.add(f.id);
      fields.push(f);
    }
  }

  const actions: GatewayAction[] = [];
  const seenActionIds = new Set<string>();
  for (const item of rawActions.slice(0, MAX_ACTIONS)) {
    const a = normalizeAction(item);
    if (a && !seenActionIds.has(a.id)) {
      seenActionIds.add(a.id);
      actions.push(a);
    }
  }

  if (actions.length === 0) {
    return null;
  }

  const version =
    typeof raw.version === "number" && Number.isFinite(raw.version) ? raw.version : 1;

  return {
    version,
    title: normalizeLocalizedText(raw.title),
    subtitle: normalizeLocalizedText(raw.subtitle),
    fields,
    actions,
  };
}

function matchesSingleCondition(
  cond: GatewayFieldCondition,
  values: DynamicFieldValues,
): boolean {
  const actual = values[cond.field];
  if (cond.equals !== undefined && actual !== cond.equals) return false;
  if (cond.notEquals !== undefined && actual === cond.notEquals) return false;
  if (cond.in !== undefined && !cond.in.includes(actual as string | number | boolean)) {
    return false;
  }
  if (cond.truthy === true && !actual) return false;
  if (cond.falsy === true && Boolean(actual)) return false;
  return true;
}

export function evaluateShowWhen(
  showWhen: GatewayFieldCondition | GatewayFieldCondition[] | undefined,
  values: DynamicFieldValues,
): boolean {
  if (!showWhen) return true;
  if (Array.isArray(showWhen)) {
    return showWhen.every((cond) => matchesSingleCondition(cond, values));
  }
  return matchesSingleCondition(showWhen, values);
}

export interface ResolvedFieldOption {
  value: string;
  label: string;
  date_de?: string;
  name?: string;
}

export function buildFieldOptions(
  field: GatewayField,
  services: OptionSourceService[],
  streams: OptionSourceStream[],
  locale: Locale,
): ResolvedFieldOption[] {
  const result: ResolvedFieldOption[] = [];

  if (field.emptyOptionLabel !== undefined) {
    result.push({
      value: "",
      label: resolveLocalizedText(field.emptyOptionLabel, locale),
    });
  }

  if (field.optionsFrom === "services") {
    for (const svc of services) {
      result.push({
        value: svc.id,
        label: svc.label,
        date_de: svc.date_de,
        name: svc.name,
      });
    }
  } else if (field.optionsFrom === "streams") {
    for (const st of streams) {
      result.push({
        value: st.id,
        label: st.title,
        date_de: extractDateToken(st.title),
        name: st.title,
      });
    }
  }

  if (Array.isArray(field.options)) {
    for (const opt of field.options) {
      if (!result.some((existing) => existing.value === opt.value)) {
        result.push({
          value: opt.value,
          label: resolveLocalizedText(opt.label, locale),
          date_de: opt.date_de,
          name: opt.name,
        });
      }
    }
  }

  return result;
}

export function findMatchingDynamicOption(
  title: string,
  field: GatewayField,
  services: OptionSourceService[],
  streams: OptionSourceStream[],
  locale: Locale,
): string | null {
  const clean = title.trim();
  if (!clean) return null;
  const options = buildFieldOptions(field, services, streams, locale).filter(
    (o) => o.value !== "",
  );
  if (options.length === 0) return null;

  const dateDE = extractDateToken(clean);
  if (dateDE) {
    const byDate = options.find((o) => {
      if (o.date_de && o.date_de === dateDE) return true;
      return extractDateToken(o.label) === dateDE;
    });
    if (byDate) return byDate.value;
  }

  const low = clean.toLowerCase();
  const byName = options.find((o) => {
    const candidate = (o.name || o.label || "").trim().toLowerCase();
    return candidate.length >= 4 && (low.includes(candidate) || candidate.includes(low.slice(0, 12).trim()));
  });
  return byName ? byName.value : null;
}

export function computeInitialFieldValues(
  schema: GatewayUiSchema,
  persisted: DynamicFieldValues,
  designTitle: string,
  services: OptionSourceService[],
  streams: OptionSourceStream[],
  locale: Locale,
): {
  values: DynamicFieldValues;
  autoFilledFields: Record<string, boolean>;
  autoMatchedFields: Record<string, boolean>;
} {
  const values: DynamicFieldValues = {};
  const autoFilledFields: Record<string, boolean> = {};
  const autoMatchedFields: Record<string, boolean> = {};
  const cleanTitle = designTitle.trim();

  for (const field of schema.fields) {
    if (field.type === "info") continue;

    if (field.defaultValue !== undefined) {
      values[field.id] = field.defaultValue;
    } else if (field.type === "checkbox" || field.type === "switch") {
      values[field.id] = false;
    } else if (field.type === "number") {
      values[field.id] = field.min !== undefined ? field.min : 0;
    } else {
      values[field.id] = "";
    }

    if (field.persist !== false && persisted[field.id] !== undefined) {
      const saved = persisted[field.id];
      if (
        (field.type === "checkbox" || field.type === "switch") &&
        typeof saved === "boolean"
      ) {
        values[field.id] = saved;
      } else if (field.type === "number" && typeof saved === "number" && Number.isFinite(saved)) {
        values[field.id] = saved;
      } else if (
        (field.type === "text" ||
          field.type === "textarea" ||
          field.type === "select" ||
          field.type === "segmented") &&
        typeof saved === "string"
      ) {
        values[field.id] = saved;
      }
    }

    if (field.autoFill === "designTitle" && cleanTitle) {
      values[field.id] = cleanTitle;
      autoFilledFields[field.id] = true;
    }
  }

  for (const field of schema.fields) {
    if (field.autoMatch === "date_or_title" && cleanTitle) {
      const match = findMatchingDynamicOption(cleanTitle, field, services, streams, locale);
      if (match) {
        values[field.id] = match;
        autoMatchedFields[field.id] = true;
      }
    }
  }

  return { values, autoFilledFields, autoMatchedFields };
}

export function buildDemoMediaUploaderSchema(): GatewayUiSchema {
  return {
    version: 1,
    title: {
      de: "Media Uploader",
      en: "Media Uploader",
    },
    subtitle: {
      de: "Beispiel einer n8n-gesteuerten App-Oberfläche",
      en: "Sample n8n-driven app interface",
    },
    fields: [
      {
        id: "title",
        type: "text",
        label: { de: "Dateiname / Titel", en: "File name / title" },
        placeholder: { de: "z. B. Gottesdienst 13.12.2026", en: "e.g. Sunday Service 13.12.2026" },
        autoFill: "designTitle",
        required: true,
        persist: false,
      },
      {
        id: "uploadMode",
        type: "segmented",
        label: { de: "Export-Modus", en: "Export mode" },
        defaultValue: "images",
        persist: true,
        options: [
          { value: "images", label: { de: "Alle PNG", en: "All PNG" } },
          { value: "pdf", label: { de: "1 PDF", en: "Single PDF" } },
          { value: "single_page", label: { de: "1 Seite", en: "1 page" } },
        ],
      },
      {
        id: "page",
        type: "number",
        label: { de: "Seitennummer", en: "Page number" },
        defaultValue: 1,
        min: 1,
        max: 100,
        step: 1,
        persist: false,
        showWhen: { field: "uploadMode", equals: "single_page" },
      },
      {
        id: "pages",
        type: "text",
        label: { de: "Seitenauswahl (optional)", en: "Pages filter (optional)" },
        placeholder: { de: "z. B. 1-3, 5 (leer = alle)", en: "e.g. 1-3, 5 (blank = all)" },
        persist: false,
        showWhen: { field: "uploadMode", in: ["images", "pdf"] },
      },
      {
        id: "serviceId",
        type: "select",
        label: { de: "WorshipTools Ablauf (optional)", en: "WorshipTools Cuelist (optional)" },
        optionsFrom: "services",
        emptyOptionLabel: { de: "Nur in Mediathek hochladen", en: "Library only (no cuelist)" },
        autoMatch: "date_or_title",
        persist: false,
      },
      {
        id: "cuelistGroup",
        type: "text",
        label: { de: "Ziel-Gruppe im Ablauf (optional)", en: "Target cuelist group (optional)" },
        placeholder: { de: "z. B. Medien oder Werbung", en: "e.g. Media or Announcements" },
        persist: true,
        section: { de: "Ablauf- & Export-Optionen", en: "Cuelist & export options" },
        showWhen: { field: "serviceId", truthy: true },
      },
      {
        id: "autoAdvanceSeconds",
        type: "number",
        label: { de: "PDF Auto-Advance (Sek., 0 = aus)", en: "PDF auto-advance (sec., 0 = off)" },
        defaultValue: 0,
        min: 0,
        max: 120,
        step: 1,
        persist: true,
        section: { de: "Ablauf- & Export-Optionen", en: "Cuelist & export options" },
        showWhen: [
          { field: "uploadMode", equals: "pdf" },
          { field: "serviceId", truthy: true },
        ],
      },
      {
        id: "autoAdvanceLoop",
        type: "checkbox",
        label: { de: "Endlosschleife (Loop)", en: "Endless loop" },
        defaultValue: false,
        persist: true,
        section: { de: "Ablauf- & Export-Optionen", en: "Cuelist & export options" },
        showWhen: [
          { field: "uploadMode", equals: "pdf" },
          { field: "serviceId", truthy: true },
        ],
      },
      {
        id: "overwrite",
        type: "checkbox",
        label: { de: "Bestehende Dateien überschreiben", en: "Overwrite existing library files" },
        defaultValue: true,
        persist: true,
        section: { de: "Ablauf- & Export-Optionen", en: "Cuelist & export options" },
      },
    ],
    actions: [
      {
        id: "upload_media",
        label: { de: "Nach WorshipTools hochladen", en: "Upload to WorshipTools" },
        loadingLabel: { de: "Exportiere & lade hoch…", en: "Exporting & uploading…" },
        endpoint: "/canva-action",
        variant: "primary",
        requiresFields: ["title"],
        extraPayload: { skipCuelist: false },
      },
      {
        id: "library_only",
        label: { de: "Nur Mediathek", en: "Library only" },
        loadingLabel: { de: "Lade hoch…", en: "Uploading…" },
        endpoint: "/canva-action",
        variant: "secondary",
        size: "small",
        requiresFields: ["title"],
        extraPayload: { skipCuelist: true },
      },
    ],
  };
}
