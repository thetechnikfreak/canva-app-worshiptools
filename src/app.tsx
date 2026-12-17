import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Accordion,
  AccordionItem,
  Alert,
  AppUiProvider,
  ArrowLeftIcon,
  Box,
  Button,
  Checkbox,
  CogIcon,
  Column,
  Columns,
  CopyIcon,
  FormField,
  Link,
  LoadingIndicator,
  NumberInput,
  RedoIcon,
  Rows,
  SegmentedControl,
  Select,
  Text,
  TextInput,
  Title,
} from "@canva/app-ui-kit";
import "@canva/app-ui-kit/styles.css";
import { requestOpenExternalUrl } from "@canva/platform";
import {
  buildDemoContext,
  executeGatewayAction,
  extractGermanDate,
  fetchContext,
  publishAll,
  publishThumbnailOnly,
  readCanvaIdentity,
  readDesignTitle,
  type PublishResponse,
  type ServiceItem,
  type StreamItem,
} from "./api";
import { DynamicAppView } from "./DynamicAppView";
import { useAppMessages } from "./i18n";
import { MESSAGES } from "./messages";
import {
  buildDemoMediaUploaderSchema,
  computeInitialFieldValues,
  findMatchingDynamicOption,
  resolveLocalizedText,
  type DynamicFieldValues,
  type GatewayAction,
  type GatewayField,
  type GatewayUiSchema,
} from "./schema";
import {
  loadDynamicFieldValues,
  loadSettings,
  resetSettings,
  saveDynamicFieldValues,
  saveSettings,
  type AppSettings,
} from "./storage";

function findMatchingService(title: string, services: ServiceItem[]): ServiceItem | null {
  const dateDE = extractGermanDate(title);
  if (dateDE) {
    const byDate = services.find((s) => s.date_de === dateDE);
    if (byDate) return byDate;
  }
  const low = title.toLowerCase();
  if (!low) return null;
  return (
    services.find((s) => s.name && s.name.length >= 4 && low.includes(s.name.toLowerCase())) || null
  );
}

function findMatchingStream(title: string, streams: StreamItem[]): StreamItem | null {
  const dateDE = extractGermanDate(title);
  if (dateDE) {
    const byDate = streams.find((s) => extractGermanDate(s.title) === dateDE);
    if (byDate) return byDate;
  }
  const low = title.toLowerCase();
  if (!low) return null;
  const prefix = low.slice(0, 12).trim();
  if (prefix.length < 4) return null;
  return streams.find((s) => s.title.toLowerCase().includes(prefix)) || null;
}

type StatusBanner = {
  tone: "positive" | "warn" | "critical" | "info";
  title: string;
  lines: string[];
  openUrl?: string;
  openUrlLabel?: string;
};

type ViewMode = "publish" | "connect" | "settings";
type DemoPreset = "service" | "media";

// Non-translatable brand and example literals excluded from messages_en.json
const APP_BRAND_NAME = "WorshipTools Sync";
const GATEWAY_URL_PLACEHOLDER = "https://your-gateway.example/webhook";

export function App(): React.JSX.Element {
  const { locale, formatMessage } = useAppMessages();
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());
  const [draftBackendUrl, setDraftBackendUrl] = useState(settings.backendBaseUrl);
  const [draftTeamCode, setDraftTeamCode] = useState(settings.teamCode);

  const [view, setView] = useState<ViewMode>("publish");
  const [demoMode, setDemoMode] = useState(false);
  const [demoPreset, setDemoPreset] = useState<DemoPreset>("service");
  const [loading, setLoading] = useState(true);
  const [busyAction, setBusyAction] = useState<"all" | "wt" | "thumb" | null>(null);
  const [busyDynamicActionId, setBusyDynamicActionId] = useState<string | null>(null);

  const [designTitle, setDesignTitle] = useState("");
  const [detectedDesignTitle, setDetectedDesignTitle] = useState("");
  const [titleAutoFilled, setTitleAutoFilled] = useState(false);
  const titleEditedByUser = useRef(false);
  const detectedDesignTitleRef = useRef("");
  const designTitleRef = useRef("");
  const lastSyncedDesignTitleRef = useRef("");
  const usedDemoFallbackTitleRef = useRef(false);

  const [uiSchema, setUiSchema] = useState<GatewayUiSchema | null>(null);
  const [dynamicValues, setDynamicValues] = useState<DynamicFieldValues>({});
  const [dynamicAutoFilled, setDynamicAutoFilled] = useState<Record<string, boolean>>({});
  const [dynamicAutoMatched, setDynamicAutoMatched] = useState<Record<string, boolean>>({});
  const dynamicEditedFields = useRef<Set<string>>(new Set());

  const [services, setServices] = useState<ServiceItem[]>([]);
  const [streams, setStreams] = useState<StreamItem[]>([]);
  const [selectedServiceId, setSelectedServiceId] = useState("");
  const [selectedStreamId, setSelectedStreamId] = useState("");
  const [serviceAutoMatched, setServiceAutoMatched] = useState(false);
  const [streamAutoMatched, setStreamAutoMatched] = useState(false);
  const [thumbnailPage, setThumbnailPage] = useState(1);

  const [brandId, setBrandId] = useState("");
  const [userId, setUserId] = useState("");
  const [copiedBrand, setCopiedBrand] = useState(false);
  const [status, setStatus] = useState<StatusBanner | null>(null);

  const servicesRef = useRef<ServiceItem[]>([]);
  const streamsRef = useRef<StreamItem[]>([]);
  const uiSchemaRef = useRef<GatewayUiSchema | null>(null);
  const dynamicValuesRef = useRef<DynamicFieldValues>({});
  servicesRef.current = services;
  streamsRef.current = streams;
  uiSchemaRef.current = uiSchema;
  dynamicValuesRef.current = dynamicValues;
  designTitleRef.current = designTitle;
  detectedDesignTitleRef.current = detectedDesignTitle;

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => saveSettings({ ...prev, ...patch }));
  }, []);

  const syncAutoMatches = useCallback(
    (title: string, svcList: ServiceItem[], stList: StreamItem[]) => {
      const matchedSvc = findMatchingService(title, svcList);
      if (matchedSvc) {
        setSelectedServiceId(matchedSvc.id);
        setServiceAutoMatched(true);
      } else {
        setServiceAutoMatched(false);
      }

      const matchedStream = findMatchingStream(title, stList);
      if (matchedStream) {
        setSelectedStreamId(matchedStream.id);
        setStreamAutoMatched(true);
      } else {
        setStreamAutoMatched(false);
      }
    },
    [],
  );

  const applyDetectedTitle = useCallback(
    (candidate: string, svcList: ServiceItem[], stList: StreamItem[], forcePrefill = false) => {
      const clean = candidate.trim();
      if (!clean) return;
      detectedDesignTitleRef.current = clean;
      setDetectedDesignTitle((prev) => (prev === clean ? prev : clean));

      const shouldFill =
        !titleEditedByUser.current ||
        forcePrefill ||
        usedDemoFallbackTitleRef.current ||
        (!designTitleRef.current.trim() && clean !== lastSyncedDesignTitleRef.current);

      if (shouldFill) {
        const changed = designTitleRef.current !== clean || lastSyncedDesignTitleRef.current !== clean;
        designTitleRef.current = clean;
        lastSyncedDesignTitleRef.current = clean;
        titleEditedByUser.current = false;
        usedDemoFallbackTitleRef.current = false;
        setDesignTitle(clean);
        setTitleAutoFilled(true);
        if (changed || svcList.length > 0 || stList.length > 0) {
          syncAutoMatches(clean, svcList, stList);
        }
      }
    },
    [syncAutoMatches],
  );

  const applyDynamicSchema = useCallback(
    (
      schema: GatewayUiSchema,
      gatewayUrl: string,
      titleCandidate: string,
      svcList: ServiceItem[],
      stList: StreamItem[],
      resetEdited = false,
    ) => {
      if (resetEdited) {
        dynamicEditedFields.current = new Set();
      }
      const persisted = gatewayUrl ? loadDynamicFieldValues(gatewayUrl) : {};
      const init = computeInitialFieldValues(
        schema,
        persisted,
        titleCandidate,
        svcList,
        stList,
        locale,
      );
      setUiSchema(schema);
      setDynamicValues(init.values);
      setDynamicAutoFilled(init.autoFilledFields);
      setDynamicAutoMatched(init.autoMatchedFields);
    },
    [locale],
  );

  const applyDynamicTitleSync = useCallback(
    (freshTitle: string, svcList: ServiceItem[], stList: StreamItem[]) => {
      const schema = uiSchemaRef.current;
      const clean = freshTitle.trim();
      if (!schema || !clean) return;

      let changed = false;
      const nextValues: DynamicFieldValues = { ...dynamicValuesRef.current };
      const filledPatch: Record<string, boolean> = {};
      const matchedPatch: Record<string, boolean> = {};

      for (const field of schema.fields) {
        if (field.autoFill === "designTitle" && !dynamicEditedFields.current.has(field.id)) {
          if (nextValues[field.id] !== clean) {
            nextValues[field.id] = clean;
            filledPatch[field.id] = true;
            changed = true;
          }
        }
      }
      if (!changed) return;

      for (const field of schema.fields) {
        if (field.autoMatch === "date_or_title" && !dynamicEditedFields.current.has(field.id)) {
          const match = findMatchingDynamicOption(clean, field, svcList, stList, locale);
          if (match) {
            nextValues[field.id] = match;
            matchedPatch[field.id] = true;
          }
        }
      }

      setDynamicValues(nextValues);
      if (Object.keys(filledPatch).length > 0) {
        setDynamicAutoFilled((prev) => ({ ...prev, ...filledPatch }));
      }
      if (Object.keys(matchedPatch).length > 0) {
        setDynamicAutoMatched((prev) => ({ ...prev, ...matchedPatch }));
      }
    },
    [locale],
  );

  const syncLiveDesignTitle = useCallback(
    async (forceIfChanged = false): Promise<string> => {
      const freshTitle = await readDesignTitle();
      if (!freshTitle) return "";
      const changed = freshTitle !== lastSyncedDesignTitleRef.current;
      applyDetectedTitle(
        freshTitle,
        servicesRef.current,
        streamsRef.current,
        forceIfChanged && changed,
      );
      applyDynamicTitleSync(freshTitle, servicesRef.current, streamsRef.current);
      return freshTitle;
    },
    [applyDetectedTitle, applyDynamicTitleSync],
  );

  const loadData = useCallback(
    async (
      activeSettings: AppSettings,
      options?: { forceTitlePrefill?: boolean; preDetectedTitle?: string },
    ) => {
      setLoading(true);
      setStatus(null);
      const [detectedTitle, ctx] = await Promise.all([
        options?.preDetectedTitle !== undefined
          ? Promise.resolve(options.preDetectedTitle)
          : readDesignTitle(),
        fetchContext(activeSettings),
      ]);

      const bestTitle = detectedTitle || (ctx.status === "ok" ? ctx.designTitle : "");
      if (bestTitle) {
        applyDetectedTitle(
          bestTitle,
          ctx.status === "ok" ? ctx.services : servicesRef.current,
          ctx.status === "ok" ? ctx.streams : streamsRef.current,
          Boolean(options?.forceTitlePrefill),
        );
      }

      if (ctx.status === "unlinked") {
        if (ctx.brandId) setBrandId(ctx.brandId);
        if (ctx.userId) setUserId(ctx.userId);
        setDemoMode(false);
        setUiSchema(null);
        setView("connect");
        setLoading(false);
        return;
      }

      if (ctx.status === "error") {
        setDemoMode(false);
        setUiSchema(null);
        setStatus({
          tone: "info",
          title: formatMessage(MESSAGES.connectTitle),
          lines: [formatMessage(MESSAGES.connectionError, { err: ctx.message })],
        });
        setView("connect");
        setLoading(false);
        return;
      }

      if (ctx.brandId) setBrandId(ctx.brandId);
      if (ctx.userId) setUserId(ctx.userId);
      setServices(ctx.services);
      setStreams(ctx.streams);
      setDemoMode(false);
      setView("publish");

      const titleForMatch =
        bestTitle && (!titleEditedByUser.current || options?.forceTitlePrefill)
          ? bestTitle
          : designTitleRef.current || bestTitle;
      syncAutoMatches(titleForMatch, ctx.services, ctx.streams);

      if (ctx.ui) {
        applyDynamicSchema(
          ctx.ui,
          activeSettings.backendBaseUrl,
          titleForMatch,
          ctx.services,
          ctx.streams,
          Boolean(options?.forceTitlePrefill),
        );
      } else {
        setUiSchema(null);
      }

      setLoading(false);
    },
    [applyDetectedTitle, applyDynamicSchema, formatMessage, syncAutoMatches],
  );

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      const [detectedTitle, identity] = await Promise.all([
        readDesignTitle(),
        readCanvaIdentity(),
      ]);
      if (cancelled) return;

      if (identity.brandId) setBrandId(identity.brandId);
      if (identity.userId) setUserId(identity.userId);

      if (detectedTitle) {
        applyDetectedTitle(detectedTitle, [], [], true);
      }

      const resolved = loadSettings(identity);
      setSettings(resolved);
      setDraftBackendUrl(resolved.backendBaseUrl);
      setDraftTeamCode(resolved.teamCode);

      if (!resolved.backendBaseUrl) {
        setView("connect");
        setLoading(false);
        return;
      }

      await loadData(resolved, {
        forceTitlePrefill: true,
        preDetectedTitle: detectedTitle,
      });
    })();
    return () => {
      cancelled = true;
    };
    // Run once on mount to resolve Canva identity and conditional team preset.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (!detectedDesignTitleRef.current) {
        void syncLiveDesignTitle();
      }
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [syncLiveDesignTitle]);

  useEffect(() => {
    const onFocus = () => {
      void syncLiveDesignTitle();
    };
    const onVisibility = () => {
      if (!document.hidden) {
        void syncLiveDesignTitle();
      }
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [syncLiveDesignTitle]);

  useEffect(() => {
    if (view !== "publish") return;
    const interval = window.setInterval(() => {
      if (!document.hidden) {
        void syncLiveDesignTitle();
      }
    }, 2500);
    return () => window.clearInterval(interval);
  }, [syncLiveDesignTitle, view]);

  const enterDemoMode = useCallback(async () => {
    const liveTitle = (await readDesignTitle()) || detectedDesignTitleRef.current;
    const fallbackDemoTitle =
      locale === "de" ? "Gottesdienst 13.12.2026" : "Sunday Service 13.12.2026";
    const demoTitle = liveTitle || fallbackDemoTitle;
    const { services: demoServices, streams: demoStreams } = buildDemoContext(demoTitle, locale);
    setServices(demoServices);
    setStreams(demoStreams);
    setDemoMode(true);
    setDemoPreset("service");
    setUiSchema(null);
    setStatus(null);
    usedDemoFallbackTitleRef.current = !liveTitle;
    if (liveTitle) {
      applyDetectedTitle(liveTitle, demoServices, demoStreams, true);
    } else if (!designTitleRef.current.trim()) {
      setDesignTitle(demoTitle);
      setTitleAutoFilled(false);
    }
    syncAutoMatches(designTitleRef.current.trim() || demoTitle, demoServices, demoStreams);
    setView("publish");
  }, [applyDetectedTitle, locale, syncAutoMatches]);

  const handleSwitchDemoPreset = useCallback(
    (next: DemoPreset) => {
      setDemoPreset(next);
      setStatus(null);
      if (next === "media") {
        const schema = buildDemoMediaUploaderSchema();
        const fallbackDemoTitle =
          locale === "de" ? "Gottesdienst 13.12.2026" : "Sunday Service 13.12.2026";
        applyDynamicSchema(
          schema,
          "",
          detectedDesignTitleRef.current || designTitleRef.current.trim() || fallbackDemoTitle,
          services,
          streams,
          true,
        );
      } else {
        setUiSchema(null);
      }
    },
    [applyDynamicSchema, locale, services, streams],
  );

  const buildPublishStatus = useCallback(
    (res: PublishResponse): StatusBanner => {
      if (!res.ok) {
        const errorLines =
          Array.isArray(res.lines) && res.lines.length > 0
            ? res.lines
            : [res.error || res.message || formatMessage(MESSAGES.unknownError)];
        return {
          tone: res.tone || "critical",
          title: res.title || formatMessage(MESSAGES.errorTitle),
          lines: errorLines,
          openUrl: res.openUrl,
          openUrlLabel: res.openUrlLabel,
        };
      }

      const lines: string[] = [];
      if (Array.isArray(res.lines) && res.lines.length > 0) {
        if (res.message && !res.lines.includes(res.message)) {
          lines.push(res.message);
        }
        lines.push(...res.lines);
      } else if (res.message) {
        lines.push(res.message);
      }

      const uploaded = Array.isArray(res.uploaded) ? res.uploaded : [];
      if (uploaded.length > 0 && (!res.lines || res.lines.length === 0)) {
        const overwritten = uploaded.filter((u) => u.overwritten).length;
        lines.push(
          overwritten > 0
            ? formatMessage(MESSAGES.uploadedFilesOverwritten, {
                count: uploaded.length,
                overwritten,
              })
            : formatMessage(MESSAGES.uploadedFiles, { count: uploaded.length }),
        );
      }

      if (res.cuelist?.service_id && (!res.lines || res.lines.length === 0)) {
        const c = res.cuelist;
        const parts: string[] = [];
        if (c.werbung_updated || c.werbung_inserted) {
          const adv =
            c.auto_advance_seconds && c.auto_advance_seconds > 0
              ? ` (${c.auto_advance_seconds}s${c.auto_advance_loop ? " · Loop" : ""})`
              : "";
          parts.push(`Werbung ${c.werbung_updated || 0}/${c.werbung_inserted || 0}${adv}`);
        }
        if (c.title_updated || c.title_inserted) {
          parts.push(`Title ${c.title_updated || 0}/${c.title_inserted || 0}`);
        }
        if (c.predigt_updated || c.predigt_inserted) {
          parts.push(`Predigt ${c.predigt_updated || 0}/${c.predigt_inserted || 0}`);
        }
        if (c.songs_background_updated) {
          parts.push(`Songs BG ${c.songs_background_updated}`);
        }
        lines.push(
          formatMessage(MESSAGES.cuelistUpdated, {
            summary: parts.length ? parts.join(" · ") : c.service_name || c.service_id || "",
          }),
        );
      } else if (res.cuelist && res.cuelist.matched === false && (!res.lines || res.lines.length === 0)) {
        lines.push(formatMessage(MESSAGES.cuelistNoMatch));
      }

      if (res.cuelist_error && !lines.includes(res.cuelist_error)) {
        lines.push(res.cuelist_error);
      }

      if (res.default_background?.updated && (!res.lines || res.lines.length === 0)) {
        lines.push(formatMessage(MESSAGES.defaultBgUpdated));
      }
      if (res.default_background_error && !lines.includes(res.default_background_error)) {
        lines.push(res.default_background_error);
      }

      if (res.thumbnail_ok === true && (!res.lines || res.lines.length === 0)) {
        lines.push(formatMessage(MESSAGES.thumbnailOk));
      } else if (res.thumbnail_ok === false) {
        lines.push(
          formatMessage(MESSAGES.thumbnailErr, { err: res.thumbnail_error || "unknown" }),
        );
      }

      const partial = Boolean(
        res.cuelist_error || res.default_background_error || res.thumbnail_ok === false,
      );
      return {
        tone: res.tone || (partial ? "warn" : "positive"),
        title: res.title || formatMessage(partial ? MESSAGES.partialTitle : MESSAGES.successTitle),
        lines,
        openUrl: res.openUrl,
        openUrlLabel: res.openUrlLabel,
      };
    },
    [formatMessage],
  );

  const handleDynamicFieldChange = useCallback(
    (field: GatewayField, value: string | number | boolean) => {
      dynamicEditedFields.current.add(field.id);
      const next: DynamicFieldValues = { ...dynamicValuesRef.current, [field.id]: value };

      if (field.autoFill === "designTitle") {
        setDynamicAutoFilled((prev) => ({ ...prev, [field.id]: false }));
        const schema = uiSchemaRef.current;
        if (schema && typeof value === "string") {
          const matchedPatch: Record<string, boolean> = {};
          for (const target of schema.fields) {
            if (target.autoMatch === "date_or_title" && !dynamicEditedFields.current.has(target.id)) {
              const match = findMatchingDynamicOption(
                value,
                target,
                servicesRef.current,
                streamsRef.current,
                locale,
              );
              if (match) {
                next[target.id] = match;
                matchedPatch[target.id] = true;
              } else {
                matchedPatch[target.id] = false;
              }
            }
          }
          if (Object.keys(matchedPatch).length > 0) {
            setDynamicAutoMatched((prev) => ({ ...prev, ...matchedPatch }));
          }
        }
      }

      if (field.autoMatch === "date_or_title") {
        setDynamicAutoMatched((prev) => ({ ...prev, [field.id]: false }));
      }

      setDynamicValues(next);

      if (!demoMode && settings.backendBaseUrl && uiSchemaRef.current) {
        const persistable: DynamicFieldValues = {};
        for (const f of uiSchemaRef.current.fields) {
          if (f.persist !== false && next[f.id] !== undefined) {
            persistable[f.id] = next[f.id];
          }
        }
        saveDynamicFieldValues(settings.backendBaseUrl, persistable);
      }
    },
    [demoMode, locale, settings.backendBaseUrl],
  );

  const handleDynamicAction = async (action: GatewayAction) => {
    const schema = uiSchemaRef.current;
    const sdkTitle = await readDesignTitle();
    if (sdkTitle) {
      detectedDesignTitleRef.current = sdkTitle;
      setDetectedDesignTitle((prev) => (prev === sdkTitle ? prev : sdkTitle));
    }
    const liveTitle = sdkTitle || detectedDesignTitleRef.current || designTitleRef.current.trim();
    const currentVals = dynamicValuesRef.current;
    const resolvedVals: DynamicFieldValues = { ...currentVals };
    let filledAny = false;
    const filledPatch: Record<string, boolean> = {};

    if (schema && liveTitle) {
      for (const field of schema.fields) {
        if (field.autoFill !== "designTitle") continue;
        const val = resolvedVals[field.id];
        const isBlank = typeof val !== "string" || !val.trim();
        if (!dynamicEditedFields.current.has(field.id) || isBlank) {
          if (resolvedVals[field.id] !== liveTitle) {
            resolvedVals[field.id] = liveTitle;
            filledPatch[field.id] = true;
            filledAny = true;
          }
        }
      }
    }

    if (filledAny) {
      dynamicValuesRef.current = resolvedVals;
      setDynamicValues(resolvedVals);
      setDynamicAutoFilled((prev) => ({ ...prev, ...filledPatch }));
    }

    if (schema && action.requiresFields) {
      for (const fieldId of action.requiresFields) {
        const val = resolvedVals[fieldId];
        const empty =
          typeof val === "string"
            ? val.trim().length === 0
            : typeof val === "number"
              ? !Number.isFinite(val)
              : !val;
        if (empty) {
          const fDef = schema.fields.find((f) => f.id === fieldId);
          const fLabel = fDef ? resolveLocalizedText(fDef.label, locale) || fieldId : fieldId;
          setStatus({
            tone: "warn",
            title: formatMessage(MESSAGES.errorTitle),
            lines: [formatMessage(MESSAGES.missingRequiredField, { field: fLabel })],
          });
          return;
        }
      }
    }

    setBusyDynamicActionId(action.id);
    setStatus(null);
    try {
      if (demoMode) {
        await new Promise((resolve) => setTimeout(resolve, 500));
        setStatus({
          tone: "positive",
          title: formatMessage(MESSAGES.successTitle),
          lines: [
            formatMessage(MESSAGES.demoActionOk, {
              action: resolveLocalizedText(action.label, locale),
            }),
          ],
        });
        return;
      }

      const res = await executeGatewayAction(settings, action, resolvedVals, liveTitle);
      if (res.fieldUpdates && typeof res.fieldUpdates === "object") {
        setDynamicValues((prev) => ({ ...prev, ...res.fieldUpdates }));
      }
      setStatus(buildPublishStatus(res));
      if (res.refreshContext && res.ok) {
        await loadData(settings);
      }
    } catch (err) {
      setStatus({
        tone: "critical",
        title: formatMessage(MESSAGES.errorTitle),
        lines: [err instanceof Error ? err.message : String(err)],
      });
    } finally {
      setBusyDynamicActionId(null);
    }
  };

  const handlePublish = async (mode: "all" | "wt") => {
    let cleanTitle = designTitle.trim();
    if (!titleEditedByUser.current) {
      const liveTitle = await readDesignTitle();
      if (liveTitle) {
        cleanTitle = liveTitle;
        if (liveTitle !== designTitle || liveTitle !== detectedDesignTitleRef.current) {
          applyDetectedTitle(liveTitle, servicesRef.current, streamsRef.current, true);
        }
      }
    }
    if (!cleanTitle) {
      const fallbackTitle = (await readDesignTitle()) || detectedDesignTitleRef.current;
      if (fallbackTitle) {
        cleanTitle = fallbackTitle;
        applyDetectedTitle(fallbackTitle, servicesRef.current, streamsRef.current, true);
      }
    }
    if (!cleanTitle) {
      setStatus({
        tone: "warn",
        title: formatMessage(MESSAGES.errorTitle),
        lines: [formatMessage(MESSAGES.missingTitle)],
      });
      return;
    }

    setBusyAction(mode);
    setStatus(null);
    try {
      if (demoMode) {
        await new Promise((resolve) => setTimeout(resolve, 600));
        setStatus({
          tone: "positive",
          title: formatMessage(MESSAGES.successTitle),
          lines: [formatMessage(MESSAGES.demoPublishOk)],
        });
        return;
      }

      const res = await publishAll(settings, {
        title: cleanTitle,
        serviceId: selectedServiceId || null,
        overwrite: settings.overwrite,
        applyToCuelist: settings.applyToCuelist,
        autoAdvanceSeconds: settings.autoAdvanceSeconds,
        autoAdvanceLoop: settings.autoAdvanceLoop,
        setSongBackground: settings.setSongBackground,
        publishThumbnail: mode === "all" && Boolean(selectedStreamId),
        videoId: mode === "all" ? selectedStreamId || null : null,
        thumbnailPage,
      });
      setStatus(buildPublishStatus(res));
    } catch (err) {
      setStatus({
        tone: "critical",
        title: formatMessage(MESSAGES.errorTitle),
        lines: [err instanceof Error ? err.message : String(err)],
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleThumbOnly = async () => {
    if (!selectedStreamId) {
      setStatus({
        tone: "warn",
        title: formatMessage(MESSAGES.errorTitle),
        lines: [formatMessage(MESSAGES.missingStream)],
      });
      return;
    }
    setBusyAction("thumb");
    setStatus(null);
    try {
      if (demoMode) {
        await new Promise((resolve) => setTimeout(resolve, 400));
        setStatus({
          tone: "positive",
          title: formatMessage(MESSAGES.successTitle),
          lines: [formatMessage(MESSAGES.demoPublishOk)],
        });
        return;
      }

      const res = await publishThumbnailOnly(settings, {
        videoId: selectedStreamId,
        page: thumbnailPage,
      });
      setStatus(buildPublishStatus(res));
    } catch (err) {
      setStatus({
        tone: "critical",
        title: formatMessage(MESSAGES.errorTitle),
        lines: [err instanceof Error ? err.message : String(err)],
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleRefresh = () => {
    if (demoMode) {
      void readDesignTitle().then((fresh) => {
        if (fresh) {
          titleEditedByUser.current = false;
          usedDemoFallbackTitleRef.current = false;
          applyDetectedTitle(fresh, services, streams, true);
          applyDynamicTitleSync(fresh, services, streams);
        }
      });
      return;
    }
    const forceTitlePrefill =
      !designTitleRef.current.trim() ||
      !titleEditedByUser.current ||
      usedDemoFallbackTitleRef.current;
    if (forceTitlePrefill) {
      titleEditedByUser.current = false;
    }
    void loadData(settings, { forceTitlePrefill });
  };

  const handleSaveSettings = async () => {
    const trimmedUrl = draftBackendUrl.trim().replace(/\/+$/, "");
    if (!trimmedUrl || !/^https?:\/\//i.test(trimmedUrl)) {
      setStatus({
        tone: "warn",
        title: formatMessage(MESSAGES.errorTitle),
        lines: [formatMessage(MESSAGES.backendUrlRequired)],
      });
      return;
    }
    const next = saveSettings({
      ...settings,
      backendBaseUrl: trimmedUrl,
      teamCode: draftTeamCode,
    });
    setSettings(next);
    setDraftBackendUrl(next.backendBaseUrl);
    await loadData(next, {
      forceTitlePrefill: !titleEditedByUser.current || usedDemoFallbackTitleRef.current,
    });
  };

  const handleDisconnectReset = () => {
    const defaults = resetSettings();
    setSettings(defaults);
    setDraftBackendUrl(defaults.backendBaseUrl);
    setDraftTeamCode(defaults.teamCode);
    setServices([]);
    setStreams([]);
    setSelectedServiceId("");
    setSelectedStreamId("");
    setServiceAutoMatched(false);
    setStreamAutoMatched(false);
    setDemoMode(false);
    setDemoPreset("service");
    setUiSchema(null);
    setDynamicValues({});
    setDynamicAutoFilled({});
    setDynamicAutoMatched({});
    dynamicEditedFields.current = new Set();
    titleEditedByUser.current = false;
    usedDemoFallbackTitleRef.current = false;
    const restoredTitle = detectedDesignTitleRef.current;
    designTitleRef.current = restoredTitle;
    lastSyncedDesignTitleRef.current = restoredTitle;
    setDesignTitle(restoredTitle);
    setTitleAutoFilled(Boolean(restoredTitle));
    setStatus({
      tone: "info",
      title: formatMessage(MESSAGES.connectTitle),
      lines: [formatMessage(MESSAGES.disconnectedMsg)],
    });
    setView("connect");
  };

  const handleCopyBrandId = async () => {
    if (!brandId) return;
    try {
      await navigator.clipboard.writeText(brandId);
      setCopiedBrand(true);
      setTimeout(() => setCopiedBrand(false), 2000);
    } catch {
      setCopiedBrand(false);
    }
  };

  const openExternal = useCallback((url: string) => {
    void requestOpenExternalUrl({ url });
  }, []);

  const serviceOptions = useMemo(
    () => [
      { value: "", label: formatMessage(MESSAGES.serviceAutoOption) },
      ...services.map((s) => ({ value: s.id, label: s.label })),
    ],
    [formatMessage, services],
  );

  const streamOptions = useMemo(
    () => [
      { value: "", label: formatMessage(MESSAGES.streamNoneOption) },
      ...streams.map((st) => ({ value: st.id, label: st.title })),
    ],
    [formatMessage, streams],
  );

  const isBusy = busyAction !== null || busyDynamicActionId !== null;
  const headerTitle =
    view === "publish" && uiSchema?.title
      ? resolveLocalizedText(uiSchema.title, locale) || APP_BRAND_NAME
      : APP_BRAND_NAME;
  const headerSubtitle =
    view === "publish" && uiSchema?.subtitle
      ? resolveLocalizedText(uiSchema.subtitle, locale) || formatMessage(MESSAGES.appSubtitle)
      : formatMessage(MESSAGES.appSubtitle);

  return (
    <AppUiProvider>
      <Box padding="2u">
        <Rows spacing="1.5u">
          <Columns spacing="1u" alignY="center">
            <Column width="fluid">
              <Title size="small">{headerTitle}</Title>
              <Text size="xsmall" tone="secondary">
                {headerSubtitle}
              </Text>
            </Column>
            {view === "publish" ? (
              <>
                <Column width="content">
                  <Button
                    variant="tertiary"
                    size="small"
                    icon={RedoIcon}
                    ariaLabel={formatMessage(MESSAGES.refresh)}
                    disabled={loading || isBusy}
                    onClick={handleRefresh}
                  />
                </Column>
                <Column width="content">
                  <Button
                    variant="tertiary"
                    size="small"
                    icon={CogIcon}
                    ariaLabel={formatMessage(MESSAGES.settings)}
                    onClick={() => {
                      setDraftBackendUrl(settings.backendBaseUrl);
                      setDraftTeamCode(settings.teamCode);
                      setView("settings");
                    }}
                  />
                </Column>
              </>
            ) : view === "settings" ? (
              <Column width="content">
                <Button
                  variant="tertiary"
                  size="small"
                  icon={ArrowLeftIcon}
                  ariaLabel={formatMessage(MESSAGES.back)}
                  onClick={() => setView("publish")}
                />
              </Column>
            ) : null}
          </Columns>

          {loading ? (
            <Box paddingY="3u" display="flex" justifyContent="center" alignItems="center">
              <Rows spacing="1u" align="center">
                <LoadingIndicator size="medium" />
                <Text size="small" tone="secondary">
                  {formatMessage(MESSAGES.loading)}
                </Text>
              </Rows>
            </Box>
          ) : view === "connect" ? (
            <Rows spacing="1.5u">
              <Text size="small" tone="secondary">
                {formatMessage(MESSAGES.connectBody)}
              </Text>

              <FormField
                label={formatMessage(MESSAGES.backendUrlLabel)}
                control={(props) => (
                  <TextInput
                    id={props.id}
                    error={props.error}
                    type="url"
                    value={draftBackendUrl}
                    placeholder={GATEWAY_URL_PLACEHOLDER}
                    onChange={setDraftBackendUrl}
                  />
                )}
              />

              <FormField
                label={formatMessage(MESSAGES.teamCodeLabel)}
                control={(props) => (
                  <TextInput
                    id={props.id}
                    error={props.error}
                    value={draftTeamCode}
                    placeholder={formatMessage(MESSAGES.teamCodePlaceholder)}
                    onChange={setDraftTeamCode}
                  />
                )}
              />

              <Button variant="primary" stretch onClick={() => void handleSaveSettings()}>
                {formatMessage(MESSAGES.connectBtn)}
              </Button>

              <Button variant="secondary" stretch onClick={() => void enterDemoMode()}>
                {formatMessage(MESSAGES.tryDemo)}
              </Button>

              <Accordion>
                <AccordionItem title={formatMessage(MESSAGES.teamSetupToggle)}>
                  <Rows spacing="1u">
                    <Text size="xsmall" tone="secondary">
                      {formatMessage(MESSAGES.teamSetupBody)}
                    </Text>
                    {brandId && (
                      <FormField
                        label={formatMessage(MESSAGES.brandIdLabel)}
                        control={(props) => (
                          <Columns spacing="0.5u" alignY="center">
                            <Column width="fluid">
                              <TextInput
                                id={props.id}
                                error={props.error}
                                value={brandId}
                                onChange={() => {}}
                              />
                            </Column>
                            <Column width="content">
                              <Button
                                variant="secondary"
                                size="small"
                                icon={CopyIcon}
                                onClick={() => void handleCopyBrandId()}
                              >
                                {formatMessage(copiedBrand ? MESSAGES.copied : MESSAGES.copy)}
                              </Button>
                            </Column>
                          </Columns>
                        )}
                      />
                    )}
                    {userId && (
                      <Text size="xsmall" tone="tertiary">
                        {formatMessage(MESSAGES.userIdLabel, { userId })}
                      </Text>
                    )}
                  </Rows>
                </AccordionItem>
              </Accordion>
            </Rows>
          ) : view === "settings" ? (
            <Rows spacing="1.5u">
              <FormField
                label={formatMessage(MESSAGES.backendUrlLabel)}
                control={(props) => (
                  <TextInput
                    id={props.id}
                    error={props.error}
                    type="url"
                    value={draftBackendUrl}
                    placeholder={GATEWAY_URL_PLACEHOLDER}
                    onChange={setDraftBackendUrl}
                  />
                )}
              />

              <FormField
                label={formatMessage(MESSAGES.teamCodeLabel)}
                control={(props) => (
                  <TextInput
                    id={props.id}
                    error={props.error}
                    value={draftTeamCode}
                    placeholder={formatMessage(MESSAGES.teamCodePlaceholder)}
                    onChange={setDraftTeamCode}
                  />
                )}
              />

              <Button variant="primary" stretch onClick={() => void handleSaveSettings()}>
                {formatMessage(MESSAGES.saveReconnect)}
              </Button>

              <Button variant="secondary" stretch onClick={handleDisconnectReset}>
                {formatMessage(MESSAGES.disconnectReset)}
              </Button>

              <Accordion>
                <AccordionItem title={formatMessage(MESSAGES.teamSetupToggle)}>
                  <Rows spacing="1u">
                    <Text size="xsmall" tone="secondary">
                      {formatMessage(MESSAGES.teamSetupBody)}
                    </Text>
                    {brandId && (
                      <FormField
                        label={formatMessage(MESSAGES.brandIdLabel)}
                        control={(props) => (
                          <Columns spacing="0.5u" alignY="center">
                            <Column width="fluid">
                              <TextInput
                                id={props.id}
                                error={props.error}
                                value={brandId}
                                onChange={() => {}}
                              />
                            </Column>
                            <Column width="content">
                              <Button
                                variant="secondary"
                                size="small"
                                icon={CopyIcon}
                                onClick={() => void handleCopyBrandId()}
                              >
                                {formatMessage(copiedBrand ? MESSAGES.copied : MESSAGES.copy)}
                              </Button>
                            </Column>
                          </Columns>
                        )}
                      />
                    )}
                    {userId && (
                      <Text size="xsmall" tone="tertiary">
                        {formatMessage(MESSAGES.userIdLabel, { userId })}
                      </Text>
                    )}
                  </Rows>
                </AccordionItem>
              </Accordion>
            </Rows>
          ) : (
            <Rows spacing="1.5u">
              {demoMode && (
                <>
                  <Alert tone="info" title={formatMessage(MESSAGES.demoBannerTitle)}>
                    {formatMessage(MESSAGES.demoBannerBody)}
                  </Alert>
                  <FormField
                    label={formatMessage(MESSAGES.demoPresetLabel)}
                    control={(props) => (
                      <SegmentedControl
                        id={props.id}
                        value={demoPreset}
                        options={[
                          {
                            value: "service",
                            label: formatMessage(MESSAGES.demoPresetService),
                          },
                          {
                            value: "media",
                            label: formatMessage(MESSAGES.demoPresetMedia),
                          },
                        ]}
                        onChange={(val) => handleSwitchDemoPreset(val as DemoPreset)}
                      />
                    )}
                  />
                </>
              )}

              {uiSchema ? (
                <DynamicAppView
                  schema={uiSchema}
                  locale={locale}
                  services={services}
                  streams={streams}
                  values={dynamicValues}
                  autoFilledFields={dynamicAutoFilled}
                  autoMatchedFields={dynamicAutoMatched}
                  detectedDesignTitle={detectedDesignTitle}
                  busyActionId={busyDynamicActionId}
                  onChangeField={handleDynamicFieldChange}
                  onTriggerAction={(action) => void handleDynamicAction(action)}
                />
              ) : (
                <>
                  <FormField
                    label={formatMessage(MESSAGES.designTitleLabel)}
                    description={
                      titleAutoFilled
                        ? formatMessage(MESSAGES.titlePrefilled)
                        : !designTitle.trim() && detectedDesignTitle
                          ? formatMessage(MESSAGES.titleUsesDesignDefault, {
                              title: detectedDesignTitle,
                            })
                          : undefined
                    }
                    control={(props) => (
                      <TextInput
                        id={props.id}
                        error={props.error}
                        value={designTitle}
                        placeholder={
                          detectedDesignTitle || formatMessage(MESSAGES.designTitlePlaceholder)
                        }
                        onChange={(val) => {
                          const trimmed = val.trim();
                          if (trimmed && trimmed === detectedDesignTitleRef.current) {
                            titleEditedByUser.current = false;
                            setTitleAutoFilled(true);
                          } else {
                            titleEditedByUser.current = true;
                            setTitleAutoFilled(false);
                          }
                          usedDemoFallbackTitleRef.current = false;
                          designTitleRef.current = val;
                          setDesignTitle(val);
                          syncAutoMatches(trimmed || detectedDesignTitleRef.current, services, streams);
                        }}
                      />
                    )}
                  />

                  <FormField
                    label={formatMessage(MESSAGES.serviceLabel)}
                    description={
                      serviceAutoMatched ? formatMessage(MESSAGES.autoMatched) : undefined
                    }
                    control={(props) => (
                      <Select
                        id={props.id}
                        error={props.error}
                        stretch
                        options={serviceOptions}
                        value={selectedServiceId}
                        onChange={(val) => {
                          setSelectedServiceId(val);
                          setServiceAutoMatched(false);
                        }}
                      />
                    )}
                  />

                  <FormField
                    label={formatMessage(MESSAGES.streamLabel)}
                    description={
                      streamAutoMatched ? formatMessage(MESSAGES.autoMatched) : undefined
                    }
                    control={(props) => (
                      <Select
                        id={props.id}
                        error={props.error}
                        stretch
                        options={streamOptions}
                        value={selectedStreamId}
                        onChange={(val) => {
                          setSelectedStreamId(val);
                          setStreamAutoMatched(false);
                        }}
                      />
                    )}
                  />

                  <Columns spacing="1u" alignY="end">
                    <Column width="1/2">
                      <FormField
                        label={formatMessage(MESSAGES.autoAdvanceLabel)}
                        control={(props) => (
                          <NumberInput
                            id={props.id}
                            error={props.error}
                            min={0}
                            max={120}
                            step={1}
                            value={settings.autoAdvanceSeconds}
                            onChange={(val) => {
                              if (typeof val === "number" && Number.isFinite(val)) {
                                updateSettings({
                                  autoAdvanceSeconds: Math.max(0, Math.min(120, Math.round(val))),
                                });
                              }
                            }}
                          />
                        )}
                      />
                    </Column>
                    <Column width="1/2">
                      <FormField
                        label={formatMessage(MESSAGES.thumbnailPageLabel)}
                        control={(props) => (
                          <NumberInput
                            id={props.id}
                            error={props.error}
                            min={1}
                            max={50}
                            step={1}
                            value={thumbnailPage}
                            onChange={(val) => {
                              if (typeof val === "number" && Number.isFinite(val)) {
                                setThumbnailPage(Math.max(1, Math.min(50, Math.round(val))));
                              }
                            }}
                          />
                        )}
                      />
                    </Column>
                  </Columns>

                  <Checkbox
                    label={formatMessage(MESSAGES.autoAdvanceLoopLabel)}
                    checked={settings.autoAdvanceLoop}
                    onChange={(_, checked) => updateSettings({ autoAdvanceLoop: checked })}
                  />
                  <Checkbox
                    label={formatMessage(MESSAGES.applyCuelistLabel)}
                    checked={settings.applyToCuelist}
                    onChange={(_, checked) => updateSettings({ applyToCuelist: checked })}
                  />
                  <Checkbox
                    label={formatMessage(MESSAGES.clearSongBgLabel)}
                    checked={settings.setSongBackground}
                    onChange={(_, checked) => updateSettings({ setSongBackground: checked })}
                  />
                  <Checkbox
                    label={formatMessage(MESSAGES.overwriteLabel)}
                    checked={settings.overwrite}
                    onChange={(_, checked) => updateSettings({ overwrite: checked })}
                  />

                  <Button
                    variant="primary"
                    stretch
                    loading={busyAction === "all"}
                    disabled={isBusy}
                    onClick={() => void handlePublish("all")}
                  >
                    {busyAction === "all"
                      ? formatMessage(MESSAGES.publishing)
                      : formatMessage(MESSAGES.publishAll)}
                  </Button>

                  <Columns spacing="1u">
                    <Column width="1/2">
                      <Button
                        variant="secondary"
                        size="small"
                        stretch
                        loading={busyAction === "wt"}
                        disabled={isBusy}
                        onClick={() => void handlePublish("wt")}
                      >
                        {formatMessage(MESSAGES.publishWtOnly)}
                      </Button>
                    </Column>
                    <Column width="1/2">
                      <Button
                        variant="secondary"
                        size="small"
                        stretch
                        loading={busyAction === "thumb"}
                        disabled={!selectedStreamId || isBusy}
                        onClick={() => void handleThumbOnly()}
                      >
                        {formatMessage(MESSAGES.publishThumbOnly)}
                      </Button>
                    </Column>
                  </Columns>
                </>
              )}
            </Rows>
          )}

          {status && (
            <Alert tone={status.tone} title={status.title} onDismiss={() => setStatus(null)}>
              <Rows spacing="0.5u">
                {status.lines.map((line, i) => (
                  <Text key={i} size="xsmall">
                    {line}
                  </Text>
                ))}
                {status.openUrl && (
                  <Link
                    href={status.openUrl}
                    requestOpenExternalUrl={() => openExternal(status.openUrl!)}
                  >
                    <Text size="xsmall">
                      {status.openUrlLabel || formatMessage(MESSAGES.openLink)}
                    </Text>
                  </Link>
                )}
              </Rows>
            </Alert>
          )}

          <Box paddingTop="1u">
            <Columns spacing="1u" align="center">
              <Column width="content">
                <Link
                  href={__SETUP_GUIDE_URL__}
                  requestOpenExternalUrl={() => openExternal(__SETUP_GUIDE_URL__)}
                >
                  <Text size="xsmall">{formatMessage(MESSAGES.setupGuide)}</Text>
                </Link>
              </Column>
              <Column width="content">
                <Link
                  href={__PRIVACY_URL__}
                  requestOpenExternalUrl={() => openExternal(__PRIVACY_URL__)}
                >
                  <Text size="xsmall">{formatMessage(MESSAGES.privacyPolicy)}</Text>
                </Link>
              </Column>
              <Column width="content">
                <Link
                  href={__TERMS_URL__}
                  requestOpenExternalUrl={() => openExternal(__TERMS_URL__)}
                >
                  <Text size="xsmall">{formatMessage(MESSAGES.termsOfUse)}</Text>
                </Link>
              </Column>
            </Columns>
          </Box>
        </Rows>
      </Box>
    </AppUiProvider>
  );
}
