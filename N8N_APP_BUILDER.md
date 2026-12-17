# n8n App Builder Schema (Server-Driven UI)

The **WorshipTools Publisher** Canva App supports two modes from the same bundle:

1. **Classic Mode (default)** — when `GET /webhook/canva-context` returns `{ ok: true, services: [...], streams: [...] }` without a `ui` object, the app renders the built-in WorshipTools Service + YouTube Live UI.
2. **Custom n8n App Mode** — when `GET /webhook/canva-context` returns a `ui` object (schema below), the Canva App renders your custom fields, conditional sections, and action buttons using native `@canva/app-ui-kit` components.

No fork, rebuild, or Canva Developer Portal upload is required when you change fields or actions — simply edit your n8n workflow.

## `GET /webhook/canva-context` Response

```json
{
  "ok": true,
  "brandId": "...",
  "userId": "...",
  "designTitle": "Sunday Service 13.12.2026",
  "services": [],
  "streams": [],
  "ui": {
    "version": 1,
    "title": { "de": "Media Uploader", "en": "Media Uploader" },
    "subtitle": { "de": "Eigene n8n-App", "en": "Custom n8n app" },
    "fields": [],
    "actions": []
  }
}
```

Localized labels accept either a plain string (`"Upload"`) or `{ "de": "Hochladen", "en": "Upload" }`.

## Supported Field Types

| Type | Component | Notes |
| --- | --- | --- |
| `text` | `TextInput` | Supports `autoFill: "designTitle"`, `placeholder`, `required`, `persist` |
| `textarea` | `MultilineInput` | Auto-growing multi-line text field |
| `number` | `NumberInput` | Supports `min`, `max`, `step`, `defaultValue` |
| `select` | `Select` | Supports static `options`, `optionsFrom: "services" \| "streams"`, `emptyOptionLabel`, `autoMatch: "date_or_title"` |
| `segmented` | `SegmentedControl` | Renders 2–4 options horizontally (automatically falls back to `Select` if > 4) |
| `checkbox` | `Checkbox` | Boolean toggle |
| `switch` | `Switch` | Boolean switch with optional `description` |
| `info` | `Alert` | Read-only banner (`tone`: `info`, `positive`, `warn`, `critical`) |

### Conditional Visibility (`showWhen`) & Sections

- Put `section: { de: "Erweitert", en: "Advanced" }` on any field to group it into a collapsible `<Accordion>`.
- Use `showWhen` with a single condition object or an array of conditions (AND):
  - `equals`, `notEquals`, `in`, `truthy`, `falsy`.

```json
{
  "id": "page",
  "type": "number",
  "label": { "de": "Seitennummer", "en": "Page number" },
  "defaultValue": 1,
  "min": 1,
  "showWhen": { "field": "uploadMode", "equals": "single_page" }
}
```

### Persistence

Values with `persist !== false` are saved in `localStorage` scoped per gateway URL and restored automatically on next launch. **Disconnect / Reset** clears them.

## Actions

Each action sends a `POST` request to `{gatewayBaseUrl}{endpoint}` with `Authorization: Bearer <CanvaUserJWT>`:

```json
{
  "id": "upload_media",
  "label": { "de": "Hochladen", "en": "Upload" },
  "loadingLabel": { "de": "Lade hoch…", "en": "Uploading…" },
  "endpoint": "/canva-action",
  "variant": "primary",
  "size": "medium",
  "group": "row",
  "includeDesignToken": true,
  "includeDesignTitle": true,
  "requiresFields": ["title"],
  "extraPayload": { "skipCuelist": false }
}
```

- `endpoint` must be a **relative path** (e.g. `"/canva-action"`). Full URLs, `//`, and `..` are rejected.
- Adjacent actions with `"group": "row"` are displayed side-by-side.
- Request body includes all field values at top level **and** nested under `values`, plus `actionId`, `designToken`, `designTitle`, and optional `teamCode`.

## Action Response Format

```json
{
  "ok": true,
  "tone": "positive",
  "title": "Done!",
  "lines": ["3 file(s) uploaded", "Appended to group Media"],
  "openUrl": "https://example.com/result",
  "openUrlLabel": "Open result",
  "refreshContext": false,
  "fieldUpdates": { "note": "" }
}
```

- `openUrl` is rendered as a clickable link via `@canva/platform` `requestOpenExternalUrl` **only if it starts with `https://`**.
- `refreshContext: true` re-fetches `/canva-context` after a successful action.
- `fieldUpdates` updates matching dynamic form fields immediately.

## Starter n8n Workflows

Ready-to-import templates are provided in [`worshiptools-api/n8n/`](https://github.com/thetechnikfreak/worshiptools-api/tree/main/n8n):

- `canva-media-uploader-starter.json` — universal Media & Slides uploader (All PNG / Single PDF / Single Page, optional cuelist group append).
- `canva-custom-app-blueprint.json` — minimal blank starter showcasing all field types and action routing.
