# WorshipTools Publisher — Canva App

Public-ready TypeScript + React Canva App built with official Canva Apps SDK APIs (`@canva/intents`, `@canva/user`, `@canva/design`, `@canva/platform`, `@canva/app-ui-kit`).

No Canva Enterprise required: once a team admin adds the team's Canva `brandId` once to the backend (`CANVA_ALLOWED_BRAND_IDS`), every teammate can open the app and publish directly with zero per-user setup. First-time users and marketplace reviewers can also explore the full workflow immediately via **Interactive Demo Mode**.

## Features

- **Automatic Design Title prefill (3-layer fallback)**: reads the current Canva design title via `getDesignMetadata()` on load, refresh, and window focus; falls back to backend Canva Connect `GET /rest/v1/designs/{designId}` (via `designToken`) if missing; and re-checks on submit.
- **One-click "Publish all"**: exports Pages 1–3 (`Title_`, `Predigt_`, `Clear_`) as PNG and pages `4..N` as PDF (`Werbung_`), uploads them into WorshipTools Presenter (overwriting same-named library items), ensures the full `Werbung` → `Main` → `Werbung` cuelist layout, sets **8 s looping auto-advance** on all `Werbung` slide cues, applies `Clear_` as looping song background and Presenter's default service background (`defaultCueBackground`), and optionally sets Page 1 as the YouTube Live thumbnail.
- **Auto-matching by date (`DD.MM.YYYY`)**: pre-selects both the matching WorshipTools service and YouTube live broadcast from the design title.
- **Server-Driven n8n App Builder (v2.2.0)**: if `GET /webhook/canva-context` returns a `ui` schema, the app dynamically renders custom inputs, conditional fields, collapsible sections, and action buttons via native `@canva/app-ui-kit` components — letting any team build a custom media uploader or workflow app purely in n8n without rebuilding the Canva bundle. See [N8N_APP_BUILDER.md](./N8N_APP_BUILDER.md).
- **Frictionless Connect & Demo Mode**: users without a configured gateway can connect their own self-hosted backend or click **Try interactive demo** (with a toggle between **Service** and **Media / n8n** views) without hitting a login wall.
- **Clean Marketplace-ready SDK usage**: uses official `@canva/platform` `requestOpenExternalUrl` links, supports Disconnect / Reset, and contains zero `window.__canva__` or undocumented reflection hacks.
- **Official Canva Localization (`@canva/app-i18n-kit` + `react-intl`, v2.3.0)**: all UI strings are defined in `src/messages.ts` in US English with translator descriptions and automatically extracted to `dist/messages_en.json` during `npm run build` (or standalone via `npm run extract`) for Canva Marketplace review. Dynamic n8n `ui` schema labels automatically follow Canva's active locale (`de` / `en`).

## Build

Optional build-time environment variables (injected via `webpack.DefinePlugin`). Copy `.env.example` to gitignored `.env.local` for local team-preset builds so personal team IDs never end up in Git:

```bash
# Team-only auto-configuration preset (matched users auto-load this gateway;
# all other users start with an empty Gateway URL and configure manually or use Demo Mode):
CANVA_PRESET_GATEWAY_URL=https://your-team-gateway.example/webhook
CANVA_PRESET_BRAND_IDS=<your-canva-brand-id>
CANVA_PRESET_USER_IDS=<optional-fallback-user-ids>

CANVA_PRIVACY_URL=https://github.com/thetechnikfreak/worshiptools-api/blob/main/PRIVACY.md
CANVA_TERMS_URL=https://github.com/thetechnikfreak/worshiptools-api/blob/main/TERMS.md
```

```bash
npm install
npm run typecheck
npm run build
```

This generates:
- `dist/app.js` — single self-contained upload bundle.
- `dist/messages_en.json` — validated US-English translation catalog for Canva Developer Portal (**Code upload → Translations**).

See [SUBMISSION_GUIDE.md](./SUBMISSION_GUIDE.md) for all 15 Canva Marketplace submission items, copy-paste answers, and reviewer instructions.
