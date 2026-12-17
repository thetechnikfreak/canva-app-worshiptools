# Canva Developer Portal & Public Marketplace Submission Guide (v2.3.0)

This guide covers **all 15 required review actions** in the Canva Developer Portal so you can copy and paste every answer directly.

---

## 1. Build Both Required Upload Files

```bash
npm install
npm run typecheck
npm run build
```

This generates:
- `dist/app.js` — single self-contained JS bundle (upload under **App source → Upload JS bundle**).
- `dist/messages_en.json` — validated US-English translation catalog extracted from `src/messages.ts` via `scripts/extract-messages.cjs` (upload under **Code upload → Translations**).

Optional build-time variables override defaults via `webpack.DefinePlugin` (copy `.env.example` to gitignored `.env.local` for local team-preset builds):
- `CANVA_PRESET_GATEWAY_URL` — loaded **only** when the signed-in Canva user matches `CANVA_PRESET_BRAND_IDS` or `CANVA_PRESET_USER_IDS`.
- `CANVA_PRESET_BRAND_IDS` — comma-separated Canva team `brandId`(s).
- `CANVA_PRESET_USER_IDS` — comma-separated fallback Canva `userId`(s).
- `CANVA_PRIVACY_URL` — defaults to `https://github.com/thetechnikfreak/worshiptools-api/blob/main/PRIVACY.md`.
- `CANVA_TERMS_URL` — defaults to `https://github.com/thetechnikfreak/worshiptools-api/blob/main/TERMS.md`.

All other users (including Canva reviewers) start on the Connect screen with an empty Gateway URL and can click **Try interactive demo** immediately.

---

## 2. Inside Canva — Required Permissions & Code Upload

1. **Intents**: Design editor (`prepareDesignEditor`).
2. **Permissions**:
   - **`canva:design:content:read`** — required so `getDesignMetadata()` can read the current design's title for automatic Export Title prefill.
   - Design token & user authentication (`getDesignToken`, `auth.getCanvaUserToken()`).
3. **External Requests (Allowlist / CSP)**:
   - Add your gateway hostname (e.g. `n8n.your-church.example`) as an allowed external domain.
4. **Code upload → JS bundle**: upload `dist/app.js`.
5. **Code upload → Translations**: upload `dist/messages_en.json` (source language: **English (US)**, uses `@canva/app-i18n-kit` + `react-intl`, all strings <= 500 chars with translator `description`s).

---

## 3. Release — Media (App Listing)

- **App Icon**: `512 × 512 px` (1:1 full-bleed PNG, no transparency issues).
- **Cover / Featured Image**: `2400 × 1800 px` (4:3 aspect ratio PNG/JPG; up to 2 images allowed).

---

## 4. Release — Links (App Listing)

- **Company / Website URL**: `https://github.com/thetechnikfreak/worshiptools-api`
- **Terms of Use URL**: `https://github.com/thetechnikfreak/worshiptools-api/blob/main/TERMS.md`
- **Privacy Policy URL**: `https://github.com/thetechnikfreak/worshiptools-api/blob/main/PRIVACY.md`
- **Support URL**: `https://github.com/thetechnikfreak/worshiptools-api/issues`

*(Alternative self-hosted HTTPS legal pages are also served at `https://<your-public-domain>/canva/privacy` and `/canva/terms`.)*

---

## 5. Release — Testing Instructions (Copy-Paste Ready)

### App / Platform Overview *(EN)*
> WorshipTools Publisher helps church media teams export Canva presentations and graphics directly into self-hosted WorshipTools Presenter cuelists and YouTube Live broadcast thumbnails — or build custom n8n-driven publishing workflows using native Canva UI components (Server-Driven UI). No Canva Enterprise plan or third-party paid login is required.

### Step-by-Step Testing Instructions *(EN)*
> 1. Open any presentation design in Canva and launch **WorshipTools Publisher**.
> 2. On the **Connect** screen, click **"Try interactive demo"** (no login or backend needed).
> 3. Confirm the **Export title** prefills from the open design (or uses the sample title) and auto-matches the sample service and YouTube stream by date (`DD.MM.YYYY`).
> 4. Test the classic **Service** demo view: adjust auto-advance seconds, thumbnail page, and checkboxes, then click **Publish all** to verify the simulated success banner (no external files are uploaded).
> 5. Switch the **Demo interface** control from **Service** to **Media / n8n** to test the dynamic n8n App Builder renderer (conditional fields for *All PNG*, *Single PDF*, and *1 page*, collapsible *Cuelist & export options* accordion, and library-only action).
> 6. Click the gear icon (**Settings**) → **Disconnect / Reset** to verify local settings clear and the app returns to the **Connect** screen.
> 7. Expand **Team admin setup (zero-config)** to view and copy the Canva `brandId`.

### Authentication Required?
> **No login required for review.** The app provides a full **Interactive Demo Mode** accessible with one click (**Try interactive demo**).
> When teams connect their own self-hosted n8n gateway, authorization uses Canva's signed user JWT (`brandId` / `userId` verified via JWKS) or an optional shared `CANVA_TEAM_ACCESS_CODE`. *(If providing a temporary live test gateway, paste the URL and temporary `CANVA_TEAM_ACCESS_CODE` here.)*

### Walkthrough Video Script (30–60 sec screen recording)
1. **0:00–0:10**: Open a multi-page presentation design in Canva and launch **WorshipTools Publisher**.
2. **0:10–0:20**: On the **Connect** screen, expand **Team admin setup** briefly, then click **Try interactive demo**.
3. **0:20–0:40**: Show the **Service** demo view (prefilled title, date-matched service & stream, toggle options, click **Publish all** → success banner).
4. **0:40–0:55**: Switch **Demo interface** to **Media / n8n**, toggle *All PNG* / *Single PDF* / *1 page* to show conditional fields & accordion, then open **Settings → Disconnect / Reset**.

Upload as an unlisted YouTube video, Loom link, or public Google Drive link (accessible without sign-in).

---

## 6. Release — Security Information (Copy-Paste Ready)

### Privacy & Data Management
- **Data collected/processed**:
  - Canva `userId` and `brandId` from Canva's signed user JWT (solely for backend authorization).
  - Open design ID, title, and user-initiated PNG/PDF/JPG exports (solely to upload to the team's configured WorshipTools Presenter and/or YouTube Live endpoint).
  - Local preferences (gateway URL, toggles, persisted dynamic field values) stored solely in browser `localStorage`.
- **Retention & storage**: No central developer database; files and metadata pass directly to the team's own self-hosted n8n gateway, WorshipTools account, and YouTube channel.
- **Data sharing / tracking / ads**: None. Zero analytics SDKs, zero advertising, zero selling/renting of data.
- **Deletion / revocation**: Users clear local data via **Settings → Disconnect / Reset**; admins revoke a team's `brandId` in n8n or revoke Canva/Google OAuth access at any time.

### Security Measures
- **Transport**: HTTPS required for gateway connections (`openUrl` links strictly enforce `https://`).
- **Authentication**: Backend n8n workflows verify Canva RS256 user & design JWTs cryptographically against Canva's official JWKS endpoint (`https://api.canva.com/rest/v1/apps/{appId}/jwks`), checking key ID (`kid`), signature, and expiry (`exp`).
- **Hardening**: Zero hardcoded secrets, API keys, or OAuth tokens in the frontend bundle. Server-Driven UI (`src/schema.ts`) renders JSON purely via official `@canva/app-ui-kit` components (no HTML injection, no `eval`, no `dangerouslySetInnerHTML`, max 40 fields / 12 actions). Action endpoints are strictly validated as relative paths only (rejects `://`, `//`, `..`).
- **Zero undocumented globals**: Zero `window.__canva__` or reflection hacks.

### Capabilities / Features
- Reads open design metadata (`title`) via `getDesignMetadata()` (`canva:design:content:read`).
- Obtains short-lived Canva user and design tokens (`auth.getCanvaUserToken()`, `getDesignToken()`) for authorized backend export/upload requests.
- Opens external documentation and legal links safely via `@canva/platform` `requestOpenExternalUrl`.
- Does **not** modify the Canva design canvas or access other users' private designs.

---

## 7. Manage — Your Details

1. Fill in all developer / contact fields (name, email, country/address as requested).
2. Check the compliance box confirming the app follows all applicable laws and regulations.

---

## 8. Team Zero-Config Reference

1. Import `n8n/canva-service-publisher.json` (or `n8n/canva-media-uploader-starter.json` / `n8n/canva-custom-app-blueprint.json`) from [worshiptools-api](https://github.com/thetechnikfreak/worshiptools-api) into n8n and set `N8N_BLOCK_ENV_ACCESS_IN_NODE=false`.
2. Open the app inside any design on your team and expand **Team admin setup (zero-config)** to copy your Canva **`brandId`**.
3. Set `CANVA_ALLOWED_BRAND_IDS=<your-brandId>` (and optional `CANVA_TEAM_ACCESS_CODE` / `PORTAL_N8N_SECRET`) in n8n.
4. Enter your gateway webhook base URL in the app once and click **Save & connect**.

---

## 9. Ready-to-Paste Marketplace Listing Copy

- **App Name**: `WorshipTools Publisher`
- **Short Description** *(EN)*:
  `Publish presentation slides and graphics directly to WorshipTools Presenter cuelists and YouTube Live.`
- **Full Description** *(EN)*:
  `WorshipTools Publisher streamlines church media preparation inside Canva. Automatically prefill the export title from your design, export Title/Sermon/Clear slides as PNGs and announcement slides as a separate PDF (excluding non-ad slides), upload and overwrite library files in WorshipTools Presenter, automatically organize cuelist sections with configurable auto-advance looping, set the Clear slide as song and default service background, and update your YouTube Live broadcast thumbnail in one click. Also supports a Server-Driven UI mode ("n8n App Builder") so any team can upload slides as media or define custom workflows purely in n8n. Try "Interactive Demo Mode" immediately with zero login.`
