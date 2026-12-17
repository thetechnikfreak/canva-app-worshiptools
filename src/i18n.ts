export type Locale = "de" | "en";

export function detectLocale(): Locale {
  if (typeof navigator !== "undefined" && navigator.language?.toLowerCase().startsWith("de")) {
    return "de";
  }
  return "en";
}

const MESSAGES = {
  de: {
    appTitle: "WorshipTools Publisher",
    appSubtitle: "Folien an WorshipTools Presenter & YouTube senden",
    refresh: "Aktualisieren",
    settings: "Einstellungen",
    back: "Zurück",
    loading: "Lade Gottesdienste & Streams…",
    designTitleLabel: "Export-Titel",
    designTitlePlaceholder: "z. B. Gottesdienst 13.12.2026",
    titlePrefilled: "Aus Canva-Design-Titel übernommen",
    serviceLabel: "WorshipTools Gottesdienst",
    serviceAutoOption: "Automatisch nach Datum / Titel zuordnen",
    streamLabel: "YouTube Livestream (optional)",
    streamNoneOption: "Kein YouTube-Thumbnail setzen",
    autoAdvanceLabel: "Werbung Auto-Advance (Sek.)",
    autoAdvanceLoopLabel: "Endlosschleife (Loop)",
    applyCuelistLabel: "In Ablauf einfügen / aktualisieren",
    clearSongBgLabel: "Clear-Folie als Lied- & Standard-Service-Hintergrund setzen",
    overwriteLabel: "Bestehende Dateien überschreiben",
    thumbnailPageLabel: "YouTube-Thumbnail Seite",
    publishAll: "Alles veröffentlichen",
    publishWtOnly: "Nur WorshipTools",
    publishThumbOnly: "Nur YouTube-Thumbnail",
    publishing: "Exportiere & veröffentliche…",
    missingStream: "Bitte wähle zuerst einen YouTube Livestream aus.",
    missingTitle: "Bitte gib einen Export-Titel ein.",
    successTitle: "Erfolgreich veröffentlicht!",
    partialTitle: "Teilweise veröffentlicht",
    errorTitle: "Fehler",
    uploadedFiles: "{count} Datei(en) hochgeladen",
    overwrittenCount: "({count} überschrieben)",
    cuelistUpdated: "Ablauf aktualisiert: {summary}",
    cuelistNoMatch: "Kein passender Gottesdienst gefunden – Dateien liegen in der Mediathek.",
    defaultBgUpdated: "Standard-Service-Hintergrund gesetzt.",
    thumbnailOk: "YouTube-Thumbnail erfolgreich gesetzt.",
    thumbnailErr: "YouTube-Thumbnail fehlgeschlagen: {err}",
    autoMatched: "Automatisch zugeordnet",
    connectTitle: "WorshipTools-Gateway verbinden",
    connectBody:
      "Verbinde dein selbst gehostetes WorshipTools-API-Gateway für Presenter-Abläufe, YouTube Live oder eigene n8n-Workflows – oder teste zuerst die interaktive Demo.",
    connectBtn: "Verbinden",
    tryDemo: "Interaktive Demo testen",
    demoBannerTitle: "Demo-Modus",
    demoBannerBody:
      "Vorschau mit Beispieldaten. Verbinde dein Gateway in den Einstellungen, um live zu veröffentlichen.",
    demoPresetLabel: "Demo-Oberfläche",
    demoPresetService: "Gottesdienst",
    demoPresetMedia: "Media / n8n",
    demoPublishOk:
      "Demo-Veröffentlichung abgeschlossen (es wurden keine externen Dateien hochgeladen). Verbinde dein Gateway in den Einstellungen, um live zu veröffentlichen.",
    demoActionOk:
      "Demo-Aktion „{action}“ ausgeführt (es wurden keine externen Dateien hochgeladen).",
    missingRequiredField: "Bitte fülle das Pflichtfeld „{field}“ aus.",
    openLink: "Link öffnen",
    customSchemaActive: "n8n-App-Oberfläche aktiv",
    teamSetupToggle: "Team-Admin-Einrichtung (Zero-Config)",
    teamSetupBody:
      "Ein Admin trägt diese Canva Team-ID (brandId) einmalig in n8n unter CANVA_ALLOWED_BRAND_IDS ein. Danach funktioniert die App für alle Teammitglieder ohne Konfiguration.",
    brandIdLabel: "Canva Team-ID (brandId)",
    userIdLabel: "Canva User-ID (Referenz)",
    copy: "Kopieren",
    copied: "Kopiert!",
    backendUrlLabel: "Gateway Webhook-URL",
    backendUrlPlaceholder: "https://dein-gateway.beispiel.de/webhook",
    backendUrlRequired: "Bitte gib eine gültige Gateway-URL ein (beginnend mit https://).",
    teamPresetApplied: "Team-Konfiguration automatisch geladen.",
    teamCodeLabel: "Zugangs- / Team-Code (optional)",
    teamCodePlaceholder: "Optional für Gäste oder Reviewer",
    saveReconnect: "Speichern & verbinden",
    disconnectReset: "Trennen / Zurücksetzen",
    disconnectedMsg: "Verbindung und lokale Einstellungen wurden zurückgesetzt.",
    privacyPolicy: "Datenschutz",
    termsOfUse: "Nutzungsbedingungen",
    setupGuide: "Einrichtungs-Anleitung",
    connectionError: "Verbindung zum Gateway fehlgeschlagen: {err}",
  },
  en: {
    appTitle: "WorshipTools Publisher",
    appSubtitle: "Publish slides to WorshipTools Presenter & YouTube",
    refresh: "Refresh",
    settings: "Settings",
    back: "Back",
    loading: "Loading services & streams…",
    designTitleLabel: "Export title",
    designTitlePlaceholder: "e.g. Sunday Service 13.12.2026",
    titlePrefilled: "Prefilled from Canva design title",
    serviceLabel: "WorshipTools Service",
    serviceAutoOption: "Auto-match by date / title",
    streamLabel: "YouTube Live Stream (optional)",
    streamNoneOption: "Do not set YouTube thumbnail",
    autoAdvanceLabel: "Ads auto-advance (sec.)",
    autoAdvanceLoopLabel: "Endless loop",
    applyCuelistLabel: "Insert / update in cuelist",
    clearSongBgLabel: "Use Clear slide as song & default service background",
    overwriteLabel: "Overwrite existing library files",
    thumbnailPageLabel: "YouTube thumbnail page",
    publishAll: "Publish all",
    publishWtOnly: "WorshipTools only",
    publishThumbOnly: "YouTube thumbnail only",
    publishing: "Exporting & publishing…",
    missingStream: "Please select a YouTube live stream first.",
    missingTitle: "Please enter an export title.",
    successTitle: "Published successfully!",
    partialTitle: "Partially published",
    errorTitle: "Error",
    uploadedFiles: "{count} file(s) uploaded",
    overwrittenCount: "({count} overwritten)",
    cuelistUpdated: "Cuelist updated: {summary}",
    cuelistNoMatch: "No matching service found – files are saved in the library.",
    defaultBgUpdated: "Default service background updated.",
    thumbnailOk: "YouTube thumbnail updated.",
    thumbnailErr: "YouTube thumbnail failed: {err}",
    autoMatched: "Auto-matched",
    connectTitle: "Connect WorshipTools Gateway",
    connectBody:
      "Connect your self-hosted WorshipTools API gateway for Presenter cuelists, YouTube Live, or custom n8n-driven workflows — or explore the interactive demo first.",
    connectBtn: "Connect",
    tryDemo: "Try interactive demo",
    demoBannerTitle: "Demo mode",
    demoBannerBody:
      "Previewing with sample services & streams. Connect your gateway in Settings to publish live.",
    demoPresetLabel: "Demo interface",
    demoPresetService: "Service",
    demoPresetMedia: "Media / n8n",
    demoPublishOk:
      "Demo publish completed (no external files were uploaded). Connect a gateway in Settings to publish live.",
    demoActionOk:
      "Demo action “{action}” completed (no external files were uploaded).",
    missingRequiredField: "Please fill in the required field “{field}”.",
    openLink: "Open link",
    customSchemaActive: "n8n app interface active",
    teamSetupToggle: "Team admin setup (zero-config)",
    teamSetupBody:
      "Add this Canva team ID (brandId) once to CANVA_ALLOWED_BRAND_IDS in your backend. After that, every teammate gets instant access with zero setup.",
    brandIdLabel: "Canva Team ID (brandId)",
    userIdLabel: "Canva User ID (reference)",
    copy: "Copy",
    copied: "Copied!",
    backendUrlLabel: "Gateway webhook base URL",
    backendUrlPlaceholder: "https://your-gateway.example/webhook",
    backendUrlRequired: "Please enter a valid gateway URL (starting with https://).",
    teamPresetApplied: "Team configuration loaded automatically.",
    teamCodeLabel: "Access / Team code (optional)",
    teamCodePlaceholder: "Optional for guests or reviewers",
    saveReconnect: "Save & connect",
    disconnectReset: "Disconnect / Reset",
    disconnectedMsg: "Disconnected and cleared local settings.",
    privacyPolicy: "Privacy",
    termsOfUse: "Terms",
    setupGuide: "Setup Guide",
    connectionError: "Could not reach gateway: {err}",
  },
} as const;

export type MessageKey = keyof typeof MESSAGES.en;

export function t(locale: Locale, key: MessageKey, vars?: Record<string, string | number>): string {
  const dict = MESSAGES[locale] || MESSAGES.en;
  let text: string = dict[key] || MESSAGES.en[key];
  if (vars) {
    for (const [k, v] of Object.entries(vars)) {
      text = text.replace(`{${k}}`, String(v));
    }
  }
  return text;
}
