import { getDesignMetadata, getDesignToken } from "@canva/design";
import { auth } from "@canva/user";
import type { Locale } from "./i18n";
import {
  normalizeUiSchema,
  sanitizeHttpsUrl,
  sanitizeRelativeEndpoint,
  type DynamicFieldValues,
  type GatewayAction,
  type GatewayUiSchema,
} from "./schema";
import type { AppSettings } from "./storage";

export interface StreamItem {
  id: string;
  title: string;
  scheduledStartTime?: string;
}

export interface CanvaIdentity {
  brandId: string;
  userId: string;
}

export interface ServiceItem {
  id: string;
  name: string;
  type: string;
  date_iso?: string;
  date_de?: string;
  label: string;
}

export type ContextResult =
  | {
      status: "ok";
      brandId: string;
      userId: string;
      authSource: string;
      designTitle: string;
      streams: StreamItem[];
      services: ServiceItem[];
      ui: GatewayUiSchema | null;
    }
  | {
      status: "unlinked";
      brandId: string;
      userId: string;
      message: string;
    }
  | {
      status: "error";
      message: string;
    };

export interface PublishPayload {
  title: string;
  serviceId?: string | null;
  overwrite: boolean;
  applyToCuelist: boolean;
  autoAdvanceSeconds: number;
  autoAdvanceLoop: boolean;
  setSongBackground: boolean;
  publishThumbnail: boolean;
  videoId?: string | null;
  thumbnailPage?: number;
}

export interface UploadedFileSummary {
  name: string;
  type?: string;
  id?: string;
  overwritten?: boolean;
}

export interface CuelistSummary {
  service_id?: string;
  service_name?: string;
  matched?: boolean;
  werbung_updated?: number;
  werbung_inserted?: number;
  title_updated?: number;
  title_inserted?: number;
  predigt_updated?: number;
  predigt_inserted?: number;
  songs_background_updated?: number;
  auto_advance_seconds?: number;
  auto_advance_loop?: boolean;
}

export interface DefaultBackgroundSummary {
  media_id?: string;
  name?: string;
  updated?: boolean;
}

export interface PublishResponse {
  ok: boolean;
  tone?: "positive" | "warn" | "critical" | "info";
  title?: string;
  lines?: string[];
  openUrl?: string;
  openUrlLabel?: string;
  refreshContext?: boolean;
  fieldUpdates?: Record<string, string | number | boolean>;
  count?: number;
  uploaded?: UploadedFileSummary[];
  cuelist?: CuelistSummary | null;
  cuelist_error?: string | null;
  default_background?: DefaultBackgroundSummary | null;
  default_background_error?: string | null;
  thumbnail_ok?: boolean | null;
  thumbnail_error?: string | null;
  error?: string;
  message?: string;
}

function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, "");
}

function formatDateDE(date: Date): string {
  const d = String(date.getDate()).padStart(2, "0");
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const y = date.getFullYear();
  return `${d}.${m}.${y}`;
}

function formatDateISO(date: Date): string {
  const d = String(date.getDate()).padStart(2, "0");
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const y = date.getFullYear();
  return `${y}-${m}-${d}`;
}

export function extractGermanDate(text: string): string {
  const m = text.match(/\b(\d{2}\.\d{2}\.\d{4})\b/);
  if (m) return m[1];
  const iso = text.match(/\b(\d{4})-(\d{2})-(\d{2})\b/);
  if (iso) return `${iso[3]}.${iso[2]}.${iso[1]}`;
  return "";
}

export function buildDemoContext(
  designTitle: string,
  locale: Locale = "en",
): {
  services: ServiceItem[];
  streams: StreamItem[];
} {
  const now = new Date();
  const daysUntilSunday = (7 - now.getDay()) % 7 || 7;
  const nextSunday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysUntilSunday);
  const followingSunday = new Date(
    nextSunday.getFullYear(),
    nextSunday.getMonth(),
    nextSunday.getDate() + 7,
  );

  const nextDe = formatDateDE(nextSunday);
  const nextIso = formatDateISO(nextSunday);
  const followingDe = formatDateDE(followingSunday);
  const followingIso = formatDateISO(followingSunday);

  const isDe = locale === "de";
  const services: ServiceItem[] = isDe
    ? [
        {
          id: "demo-svc-1",
          name: "Hoffnung & Erneuerung",
          type: "Gottesdienst",
          date_de: nextDe,
          date_iso: nextIso,
          label: `${nextDe} · Gottesdienst – Hoffnung & Erneuerung`,
        },
        {
          id: "demo-svc-2",
          name: "Lobpreisabend",
          type: "Lobpreisabend",
          date_de: followingDe,
          date_iso: followingIso,
          label: `${followingDe} · Lobpreisabend`,
        },
      ]
    : [
        {
          id: "demo-svc-1",
          name: "Hope & Renewal",
          type: "Sunday Service",
          date_de: nextDe,
          date_iso: nextIso,
          label: `${nextDe} · Sunday Service – Hope & Renewal`,
        },
        {
          id: "demo-svc-2",
          name: "Evening Worship",
          type: "Worship Night",
          date_de: followingDe,
          date_iso: followingIso,
          label: `${followingDe} · Worship Night – Evening Worship`,
        },
      ];

  const streams: StreamItem[] = isDe
    ? [
        {
          id: "demo-stream-1",
          title: `Gottesdienst Livestream ${nextDe}`,
          scheduledStartTime: `${nextIso}T09:00:00Z`,
        },
        {
          id: "demo-stream-2",
          title: `Lobpreisabend Livestream ${followingDe}`,
          scheduledStartTime: `${followingIso}T18:00:00Z`,
        },
      ]
    : [
        {
          id: "demo-stream-1",
          title: `Sunday Service Livestream ${nextDe}`,
          scheduledStartTime: `${nextIso}T09:00:00Z`,
        },
        {
          id: "demo-stream-2",
          title: `Evening Worship Livestream ${followingDe}`,
          scheduledStartTime: `${followingIso}T18:00:00Z`,
        },
      ];

  const titleDate = extractGermanDate(designTitle);
  if (titleDate && titleDate !== nextDe && titleDate !== followingDe) {
    const [dd, mm, yyyy] = titleDate.split(".");
    const titleIso = `${yyyy}-${mm}-${dd}`;
    const defaultServiceName = isDe ? "Gottesdienst" : "Service";
    const serviceType = isDe ? "Gottesdienst" : "Sunday Service";
    const cleanName =
      designTitle.replace(titleDate, "").replace(/[|–—-]+/g, " ").trim() || defaultServiceName;
    services.unshift({
      id: "demo-svc-match",
      name: cleanName,
      type: serviceType,
      date_de: titleDate,
      date_iso: titleIso,
      label: `${titleDate} · ${serviceType} – ${cleanName}`,
    });
    streams.unshift({
      id: "demo-stream-match",
      title: `${cleanName} Livestream ${titleDate}`,
      scheduledStartTime: `${titleIso}T09:00:00Z`,
    });
  }

  return { services, streams };
}

export async function readCanvaIdentity(): Promise<CanvaIdentity> {
  // Client-side payload decode is ONLY used to select the default UI preset
  // and display the team's brandId in Admin Setup; cryptographic RS256 JWT
  // verification always happens server-side in n8n.
  try {
    const token = await auth.getCanvaUserToken();
    const parts = String(token || "").split(".");
    if (parts.length !== 3) return { brandId: "", userId: "" };
    const b64 = parts[1].replace(/-/g, "+").replace(/_/g, "/");
    const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
    const binary = window.atob(padded);
    const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
    const jsonText = new TextDecoder().decode(bytes);
    const payload = JSON.parse(jsonText) as Record<string, unknown>;
    return {
      brandId: String(payload.brandId || payload.brand_id || ""),
      userId: String(payload.userId || payload.user_id || ""),
    };
  } catch {
    return { brandId: "", userId: "" };
  }
}

export async function readDesignTitle(): Promise<string> {
  try {
    const metadata = await getDesignMetadata();
    return (metadata?.title || "").trim();
  } catch {
    return "";
  }
}

export async function fetchContext(settings: AppSettings): Promise<ContextResult> {
  try {
    const [userToken, designTokenResp] = await Promise.all([
      auth.getCanvaUserToken(),
      getDesignToken().catch(() => null),
    ]);

    const base = normalizeBaseUrl(settings.backendBaseUrl);
    const params = new URLSearchParams();
    if (settings.teamCode.trim()) {
      params.set("teamCode", settings.teamCode.trim());
    }
    if (designTokenResp?.token) {
      params.set("designToken", designTokenResp.token);
    }
    const qs = params.toString();
    const url = `${base}/canva-context${qs ? `?${qs}` : ""}`;

    const resp = await fetch(url, {
      method: "GET",
      headers: {
        Authorization: `Bearer ${userToken}`,
      },
    });

    const data = (await resp.json().catch(() => ({}))) as Record<string, unknown>;

    if (resp.status === 401 || resp.status === 403) {
      if (data.error === "team_not_linked" || resp.status === 403) {
        return {
          status: "unlinked",
          brandId: String(data.brandId || ""),
          userId: String(data.userId || ""),
          message: String(data.message || "Team not linked yet"),
        };
      }
      return {
        status: "error",
        message: String(data.message || data.error || `HTTP ${resp.status}`),
      };
    }

    if (!resp.ok || data.ok === false) {
      return {
        status: "error",
        message: String(data.message || data.error || `HTTP ${resp.status}`),
      };
    }

    return {
      status: "ok",
      brandId: String(data.brandId || ""),
      userId: String(data.userId || ""),
      authSource: String(data.authSource || ""),
      designTitle: String(data.designTitle || "").trim(),
      streams: Array.isArray(data.streams) ? (data.streams as StreamItem[]) : [],
      services: Array.isArray(data.services) ? (data.services as ServiceItem[]) : [],
      ui: normalizeUiSchema(data.ui ?? data.app),
    };
  } catch (err) {
    return {
      status: "error",
      message: err instanceof Error ? err.message : String(err),
    };
  }
}

export async function publishAll(
  settings: AppSettings,
  payload: PublishPayload,
): Promise<PublishResponse> {
  const [userToken, designTokenResp] = await Promise.all([
    auth.getCanvaUserToken(),
    getDesignToken(),
  ]);

  const finalTitle = payload.title.trim() || (await readDesignTitle());
  const base = normalizeBaseUrl(settings.backendBaseUrl);
  const resp = await fetch(`${base}/canva-download`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${userToken}`,
    },
    body: JSON.stringify({
      designToken: designTokenResp.token,
      title: finalTitle,
      serviceId: payload.serviceId || null,
      overwrite: payload.overwrite,
      applyToCuelist: payload.applyToCuelist,
      autoAdvanceSeconds: payload.autoAdvanceSeconds,
      autoAdvanceLoop: payload.autoAdvanceLoop,
      setSongBackground: payload.setSongBackground,
      setDefaultBackground: payload.setSongBackground,
      publishThumbnail: payload.publishThumbnail,
      videoId: payload.videoId || null,
      thumbnailPage: payload.thumbnailPage || 1,
      teamCode: settings.teamCode.trim() || undefined,
    }),
  });

  const data = (await resp.json().catch(() => ({}))) as PublishResponse;
  if (!resp.ok) {
    return {
      ok: false,
      error: data.error || data.message || `HTTP ${resp.status}`,
    };
  }
  return data;
}

export async function publishThumbnailOnly(
  settings: AppSettings,
  params: { videoId: string; page: number },
): Promise<PublishResponse> {
  const [userToken, designTokenResp] = await Promise.all([
    auth.getCanvaUserToken(),
    getDesignToken(),
  ]);

  const base = normalizeBaseUrl(settings.backendBaseUrl);
  const resp = await fetch(`${base}/canva-thumbnail`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${userToken}`,
    },
    body: JSON.stringify({
      designToken: designTokenResp.token,
      videoId: params.videoId,
      page: params.page || 1,
      teamCode: settings.teamCode.trim() || undefined,
    }),
  });

  const data = (await resp.json().catch(() => ({}))) as PublishResponse;
  if (!resp.ok || data.ok === false) {
    return {
      ok: false,
      error: data.error || data.message || `HTTP ${resp.status}`,
    };
  }
  return { ok: true, thumbnail_ok: true };
}

export async function executeGatewayAction(
  settings: AppSettings,
  action: GatewayAction,
  values: DynamicFieldValues,
  liveDesignTitle: string,
): Promise<PublishResponse> {
  const includeDesignToken = action.includeDesignToken !== false;
  const [userToken, designTokenResp] = await Promise.all([
    auth.getCanvaUserToken(),
    includeDesignToken ? getDesignToken() : Promise.resolve(null),
  ]);

  const body: Record<string, unknown> = {
    ...values,
    ...(action.extraPayload || {}),
    actionId: action.id,
    values: { ...values },
  };

  if (designTokenResp?.token) {
    body.designToken = designTokenResp.token;
  }
  if (action.includeDesignTitle !== false) {
    const resolvedTitle = liveDesignTitle.trim() || (await readDesignTitle());
    if (resolvedTitle) {
      body.designTitle = resolvedTitle;
    }
  }
  if (settings.teamCode.trim()) {
    body.teamCode = settings.teamCode.trim();
  }

  const base = normalizeBaseUrl(settings.backendBaseUrl);
  const endpoint = sanitizeRelativeEndpoint(action.endpoint, "/canva-action");
  const resp = await fetch(`${base}${endpoint}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${userToken}`,
    },
    body: JSON.stringify(body),
  });

  const data = (await resp.json().catch(() => ({}))) as PublishResponse;
  const safeOpenUrl = sanitizeHttpsUrl(data.openUrl);
  const normalized: PublishResponse = {
    ...data,
    openUrl: safeOpenUrl || undefined,
    openUrlLabel:
      safeOpenUrl && typeof data.openUrlLabel === "string" ? data.openUrlLabel : undefined,
    lines: Array.isArray(data.lines)
      ? data.lines.map((line) => String(line))
      : undefined,
  };

  if (!resp.ok) {
    return {
      ...normalized,
      ok: false,
      error: data.error || data.message || `HTTP ${resp.status}`,
    };
  }
  return {
    ...normalized,
    ok: data.ok !== false,
  };
}
