# Canva Developer Portal & Public Marketplace Submission Guide

This app is structured to pass Canva's Public App Marketplace review **without requiring Canva Enterprise** for team-wide zero-config access.

## 1. Build the Bundle

```bash
npm install
npm run typecheck
npm run build
```

Upload the compiled single-file bundle `dist/app.js` in the [Canva Developer Portal](https://www.canva.com/developers/apps) under **App source → Upload JS bundle**.

Optional build-time variables override defaults via `webpack.DefinePlugin`:

- `CANVA_PRESET_GATEWAY_URL` — gateway webhook base URL loaded **only** when the signed-in Canva user matches `CANVA_PRESET_BRAND_IDS` or `CANVA_PRESET_USER_IDS`
- `CANVA_PRESET_BRAND_IDS` — comma-separated Canva team `brandId`(s) that receive automatic team configuration
- `CANVA_PRESET_USER_IDS` — comma-separated fallback Canva `userId`(s) that receive automatic team configuration
- `CANVA_PRIVACY_URL` — public HTTPS privacy policy URL (`https://<your-domain>/canva/privacy`)
- `CANVA_TERMS_URL` — public HTTPS terms URL (`https://<your-domain>/canva/terms`)

All other users (including Canva Marketplace reviewers) start with an empty **Gateway Webhook URL** and either enter their own backend manually or click **Try interactive demo**.

## 2. Required Permissions & Capabilities

In the Canva Developer Portal, enable:

1. **Intents**: Design editor (`prepareDesignEditor`).
2. **Permissions (REQUIRED for automatic Export Title prefill)**:
   - **`canva:design:content:read`** — required so `getDesignMetadata()` can read the current design's title directly in the editor (if omitted, `title` returns `undefined`; the app also uses a backend Canva Connect fallback via `designToken`).
   - Design token & user authentication (`getDesignToken`, `auth.getCanvaUserToken()`).
3. **External Requests (Allowlist / CSP)**:
   - Add your gateway hostname (e.g. `n8n.your-church.example`) as an allowed external domain.

## 3. Link Your Team Once (Zero-Config for Teammates)

1. Import `n8n/canva-service-publisher.json` from [worshiptools-api](https://github.com/thetechnikfreak/worshiptools-api) into n8n and set `N8N_BLOCK_ENV_ACCESS_IN_NODE=false`.
2. Open the app inside any design on your team and expand **Team admin setup (zero-config)** to copy your Canva **`brandId`**.
3. Set in n8n:
   - `CANVA_ALLOWED_BRAND_IDS=<your-copied-brandId>` (comma-separated for multiple teams)
   - `CANVA_TEAM_ACCESS_CODE=<optional-reviewer-code>`
   - `PORTAL_N8N_SECRET=<shared-secret-matching-worshiptools-api>`
4. Click **Save & connect**. Everyone on that Canva team now gets zero-config access.

## 4. Ready-to-Paste Marketplace Listing Copy

- **App Name**: `WorshipTools Publisher`
- **Short Description** *(EN)*:
  `Publish presentation slides and graphics directly to WorshipTools Presenter cuelists and YouTube Live.`
- **Full Description** *(EN)*:
  `WorshipTools Publisher streamlines church media preparation inside Canva. Automatically prefill the export title from your design, export Title/Sermon/Clear slides as PNGs and announcement slides as a separate PDF (excluding non-ad slides), upload and overwrite library files in WorshipTools Presenter, automatically organize cuelist sections (Ads → Main → Ads) with configurable auto-advance looping, set the Clear slide as song and default service background, and update your YouTube Live broadcast thumbnail in one click. Connects to your self-hosted WorshipTools API gateway — or click "Try interactive demo" to preview the workflow immediately.`
- **Privacy Policy URL**: `https://<your-public-domain>/canva/privacy`
- **Terms of Use URL**: `https://<your-public-domain>/canva/terms`
- **Supported Languages**: German (`de`) and English (`en`) — auto-selected from browser locale.

## 5. Reviewer Testing Notes (Paste Into Submission Form)

> WorshipTools Publisher connects to a self-hosted WorshipTools API + n8n gateway. No third-party login or paid plan is required to evaluate the app:
>
> 1. Click **"Try interactive demo"** on the Connect screen to explore the full publishing UI with sample WorshipTools services and YouTube Live broadcasts (including automatic design-title prefill, `DD.MM.YYYY` date matching, and a switcher between **Service** and **Media / n8n** modes — without uploading any external files).
> 2. To test live backend connectivity, enter the provided gateway URL and temporary Access / Team Code (`CANVA_TEAM_ACCESS_CODE`) and click **Connect**.
> 3. Use **Settings → Disconnect / Reset** to clear local configuration at any time.

## 6. Compliance Checklist

- Zero `window.__canva__` or undocumented globals.
- Uses `@canva/app-ui-kit` components, `@canva/intents/design` entrypoint, and `@canva/platform` `requestOpenExternalUrl` for external links.
- No hardcoded API keys, OAuth tokens, or passwords in the frontend bundle.
- Legal pages (`/canva/privacy` and `/canva/terms`) match the exact name **WorshipTools Publisher**.
- Remember to rotate or remove `CANVA_TEAM_ACCESS_CODE` after review if desired.
