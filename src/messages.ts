import { defineMessages } from "react-intl";

export const MESSAGES = defineMessages({
  appSubtitle: {
    id: "wt.appSubtitle",
    defaultMessage: "Publish slides to WorshipTools Presenter & YouTube",
    description: "Short subtitle shown below the app name in the Canva sidebar header. Do not translate 'WorshipTools Presenter' or 'YouTube'.",
  },
  refresh: {
    id: "wt.refresh",
    defaultMessage: "Refresh",
    description: "Verb (imperative). Accessible tooltip/aria-label for the header icon button that reloads services, streams, and the design title.",
  },
  settings: {
    id: "wt.settings",
    defaultMessage: "Settings",
    description: "Noun (plural). Accessible tooltip/aria-label for the gear icon button in the header that opens the Settings view.",
  },
  back: {
    id: "wt.back",
    defaultMessage: "Back",
    description: "Navigation direction. Accessible tooltip/aria-label for the header arrow button returning from Settings to the Publish view.",
  },
  loading: {
    id: "wt.loading",
    defaultMessage: "Loading services & streams…",
    description: "Status text shown below the spinner while fetching WorshipTools services and YouTube live streams from the gateway.",
  },
  designTitleLabel: {
    id: "wt.designTitleLabel",
    defaultMessage: "Export title",
    description: "Form field label for the text input naming exported files and auto-matching services. Keep short.",
  },
  designTitlePlaceholder: {
    id: "wt.designTitlePlaceholder",
    defaultMessage: "e.g. Sunday Service 13.12.2026",
    description: "Example placeholder text inside the Export title input. Keep the DD.MM.YYYY date format as an example.",
  },
  titlePrefilled: {
    id: "wt.titlePrefilled",
    defaultMessage: "Prefilled from Canva design title",
    description: "Helper text below a text input indicating the value was populated automatically from the open Canva design. Do not translate 'Canva'.",
  },
  titleUsesDesignDefault: {
    id: "wt.titleUsesDesignDefault",
    defaultMessage: "Defaults to design title: {title}",
    description: "Helper text below an empty Export title input showing the Canva design title that will be used by default. {title} is the design title.",
  },
  serviceLabel: {
    id: "wt.serviceLabel",
    defaultMessage: "WorshipTools Service",
    description: "Dropdown label for selecting the target WorshipTools Presenter service/cuelist. Do not translate 'WorshipTools'.",
  },
  serviceAutoOption: {
    id: "wt.serviceAutoOption",
    defaultMessage: "Auto-match by date / title",
    description: "Default option in the WorshipTools Service dropdown; matches automatically using date or title.",
  },
  streamLabel: {
    id: "wt.streamLabel",
    defaultMessage: "YouTube Live Stream (optional)",
    description: "Dropdown label for choosing an optional YouTube Live broadcast to update its thumbnail. Do not translate 'YouTube'.",
  },
  streamNoneOption: {
    id: "wt.streamNoneOption",
    defaultMessage: "Do not set YouTube thumbnail",
    description: "Default option in the YouTube Live Stream dropdown when no thumbnail should be uploaded. Do not translate 'YouTube'.",
  },
  autoAdvanceLabel: {
    id: "wt.autoAdvanceLabel",
    defaultMessage: "Ads auto-advance (sec.)",
    description: "Compact numeric field label (half-width column, max ~26 chars) for seconds before each announcement slide advances.",
  },
  autoAdvanceLoopLabel: {
    id: "wt.autoAdvanceLoopLabel",
    defaultMessage: "Endless loop",
    description: "Checkbox label controlling whether announcement slides restart from slide 1 after the last slide.",
  },
  applyCuelistLabel: {
    id: "wt.applyCuelistLabel",
    defaultMessage: "Insert / update in cuelist",
    description: "Checkbox label controlling whether uploaded slides are automatically inserted into or updated in the service cuelist.",
  },
  clearSongBgLabel: {
    id: "wt.clearSongBgLabel",
    defaultMessage: "Use Clear slide as song & default service background",
    description: "Checkbox label for applying the 'Clear' background slide to songs and default service background. Do not translate the slot name 'Clear'.",
  },
  overwriteLabel: {
    id: "wt.overwriteLabel",
    defaultMessage: "Overwrite existing library files",
    description: "Checkbox label controlling whether existing WorshipTools library files with the same name are replaced in place.",
  },
  thumbnailPageLabel: {
    id: "wt.thumbnailPageLabel",
    defaultMessage: "YouTube thumbnail page",
    description: "Compact numeric field label (half-width column, max ~26 chars) choosing which page becomes the YouTube thumbnail. Do not translate 'YouTube'.",
  },
  publishAll: {
    id: "wt.publishAll",
    defaultMessage: "Publish all",
    description: "Primary full-width button label (verb, max ~24 chars). Exports and publishes slides to WorshipTools and optionally YouTube.",
  },
  publishWtOnly: {
    id: "wt.publishWtOnly",
    defaultMessage: "WorshipTools only",
    description: "Compact secondary button label (half-width column, max ~22 chars). Publishes only to WorshipTools. Do not translate 'WorshipTools'.",
  },
  publishThumbOnly: {
    id: "wt.publishThumbOnly",
    defaultMessage: "YouTube thumbnail only",
    description: "Compact secondary button label (half-width column, max ~24 chars). Updates only the YouTube thumbnail. Do not translate 'YouTube'.",
  },
  publishing: {
    id: "wt.publishing",
    defaultMessage: "Exporting & publishing…",
    description: "Loading text shown on the primary button while export and upload requests are in progress.",
  },
  missingStream: {
    id: "wt.missingStream",
    defaultMessage: "Please select a YouTube live stream first.",
    description: "Warning alert shown when uploading a thumbnail without selecting a broadcast. Do not translate 'YouTube'.",
  },
  missingTitle: {
    id: "wt.missingTitle",
    defaultMessage: "Please enter an export title.",
    description: "Warning alert shown when submitting the publish form with an empty Export title field.",
  },
  successTitle: {
    id: "wt.successTitle",
    defaultMessage: "Published successfully!",
    description: "Title of the positive alert banner shown after a publish action succeeds.",
  },
  partialTitle: {
    id: "wt.partialTitle",
    defaultMessage: "Partially published",
    description: "Title of the warning alert banner shown when files uploaded but a secondary step failed.",
  },
  errorTitle: {
    id: "wt.errorTitle",
    defaultMessage: "Error",
    description: "Noun. Short title of error or validation alert banners.",
  },
  unknownError: {
    id: "wt.unknownError",
    defaultMessage: "Unknown error",
    description: "Fallback error text shown when an API call fails without a specific error message.",
  },
  uploadedFiles: {
    id: "wt.uploadedFiles",
    defaultMessage: "{count, plural, one {# file uploaded} other {# files uploaded}}",
    description: "Summary line in the status banner showing total uploaded files when none were overwritten. {count} is an integer.",
  },
  uploadedFilesOverwritten: {
    id: "wt.uploadedFilesOverwritten",
    defaultMessage: "{count, plural, one {# file uploaded ({overwritten, number} overwritten)} other {# files uploaded ({overwritten, number} overwritten)}}",
    description: "Summary line in the status banner showing total uploaded files and how many existing files were replaced. {count} and {overwritten} are integers.",
  },
  cuelistUpdated: {
    id: "wt.cuelistUpdated",
    defaultMessage: "Cuelist updated: {summary}",
    description: "Status line confirming the WorshipTools cuelist was updated. {summary} lists cue counts or the service name.",
  },
  cuelistNoMatch: {
    id: "wt.cuelistNoMatch",
    defaultMessage: "No matching service found – files are saved in the library.",
    description: "Status line shown when no WorshipTools service matched the title, so files were saved only to the media library.",
  },
  defaultBgUpdated: {
    id: "wt.defaultBgUpdated",
    defaultMessage: "Default service background updated.",
    description: "Status line confirming Presenter's account-wide default service background was changed.",
  },
  thumbnailOk: {
    id: "wt.thumbnailOk",
    defaultMessage: "YouTube thumbnail updated.",
    description: "Status line confirming the YouTube Live broadcast thumbnail was set. Do not translate 'YouTube'.",
  },
  thumbnailErr: {
    id: "wt.thumbnailErr",
    defaultMessage: "YouTube thumbnail failed: {err}",
    description: "Status line explaining why the YouTube thumbnail upload failed. {err} is the backend error text. Do not translate 'YouTube'.",
  },
  autoMatched: {
    id: "wt.autoMatched",
    defaultMessage: "Auto-matched",
    description: "Helper text below a dropdown indicating an option was selected automatically from the design title or date.",
  },
  connectTitle: {
    id: "wt.connectTitle",
    defaultMessage: "Connect WorshipTools Gateway",
    description: "Alert title on the Connect screen when disconnected or when a connection fails. Do not translate 'WorshipTools'.",
  },
  connectBody: {
    id: "wt.connectBody",
    defaultMessage: "Connect your self-hosted WorshipTools API gateway for Presenter cuelists, YouTube Live, or custom n8n-driven workflows — or explore the interactive demo first.",
    description: "Introductory text on the Connect screen. Do not translate 'WorshipTools', 'Presenter', 'YouTube Live', or 'n8n'.",
  },
  connectBtn: {
    id: "wt.connectBtn",
    defaultMessage: "Connect",
    description: "Verb (imperative). Primary button label on the Connect screen that saves the gateway URL and loads data. Max ~18 chars.",
  },
  tryDemo: {
    id: "wt.tryDemo",
    defaultMessage: "Try interactive demo",
    description: "Secondary button label on the Connect screen that opens sample data without a backend.",
  },
  demoBannerTitle: {
    id: "wt.demoBannerTitle",
    defaultMessage: "Demo mode",
    description: "Title of the info banner shown at the top while previewing sample data.",
  },
  demoBannerBody: {
    id: "wt.demoBannerBody",
    defaultMessage: "Previewing with sample services & streams. Connect your gateway in Settings to publish live.",
    description: "Body text of the Demo mode banner explaining that actions are simulated with sample data.",
  },
  demoPresetLabel: {
    id: "wt.demoPresetLabel",
    defaultMessage: "Demo interface",
    description: "Label above the segmented control in Demo mode switching between Service and Media / n8n previews.",
  },
  demoPresetService: {
    id: "wt.demoPresetService",
    defaultMessage: "Service",
    description: "Compact segmented control option (max ~14 chars) for the built-in WorshipTools Service + YouTube demo view.",
  },
  demoPresetMedia: {
    id: "wt.demoPresetMedia",
    defaultMessage: "Media / n8n",
    description: "Compact segmented control option (max ~14 chars) for the dynamic n8n media uploader demo view. Do not translate 'n8n'.",
  },
  demoPublishOk: {
    id: "wt.demoPublishOk",
    defaultMessage: "Demo publish completed (no external files were uploaded). Connect a gateway in Settings to publish live.",
    description: "Confirmation alert body shown after clicking a publish button in Demo mode.",
  },
  demoActionOk: {
    id: "wt.demoActionOk",
    defaultMessage: "Demo action “{action}” completed (no external files were uploaded).",
    description: "Confirmation alert body shown after clicking a dynamic action button in Demo mode. {action} is the button label.",
  },
  missingRequiredField: {
    id: "wt.missingRequiredField",
    defaultMessage: "Please fill in the required field “{field}”.",
    description: "Warning alert shown when a dynamic form action is missing a required value. {field} is the field label.",
  },
  openLink: {
    id: "wt.openLink",
    defaultMessage: "Open link",
    description: "Default link label inside a status alert when the backend does not provide custom link text.",
  },
  teamSetupToggle: {
    id: "wt.teamSetupToggle",
    defaultMessage: "Team admin setup (zero-config)",
    description: "Expandable accordion header revealing the team's Canva brandId for one-time admin setup.",
  },
  teamSetupBody: {
    id: "wt.teamSetupBody",
    defaultMessage: "Add this Canva team ID (brandId) once to CANVA_ALLOWED_BRAND_IDS in your backend. After that, every teammate gets instant access with zero setup.",
    description: "Help text inside the Team admin setup accordion. Do not translate 'Canva', 'brandId', or 'CANVA_ALLOWED_BRAND_IDS'.",
  },
  brandIdLabel: {
    id: "wt.brandIdLabel",
    defaultMessage: "Canva Team ID (brandId)",
    description: "Field label above the read-only Canva team ID input. Do not translate 'Canva' or 'brandId'.",
  },
  userIdLabel: {
    id: "wt.userIdLabel",
    defaultMessage: "Canva User ID (reference): {userId}",
    description: "Reference line showing the current Canva user ID inside the Team admin setup accordion. Do not translate 'Canva' or {userId}.",
  },
  copy: {
    id: "wt.copy",
    defaultMessage: "Copy",
    description: "Verb (imperative). Compact button label (max ~10 chars) next to the brandId input to copy it to the clipboard.",
  },
  copied: {
    id: "wt.copied",
    defaultMessage: "Copied!",
    description: "Past participle / confirmation. Temporary compact button label (max ~12 chars) shown right after copying brandId.",
  },
  backendUrlLabel: {
    id: "wt.backendUrlLabel",
    defaultMessage: "Gateway webhook base URL",
    description: "Form field label for the self-hosted n8n or API gateway webhook base URL.",
  },
  backendUrlRequired: {
    id: "wt.backendUrlRequired",
    defaultMessage: "Please enter a valid gateway URL (starting with https://).",
    description: "Validation warning when connecting with a missing or invalid URL. Do not translate 'https://'.",
  },
  teamCodeLabel: {
    id: "wt.teamCodeLabel",
    defaultMessage: "Access / Team code (optional)",
    description: "Form field label for an optional shared access code used by guests or reviewers.",
  },
  teamCodePlaceholder: {
    id: "wt.teamCodePlaceholder",
    defaultMessage: "Optional for guests or reviewers",
    description: "Placeholder text inside the optional Access / Team code input.",
  },
  saveReconnect: {
    id: "wt.saveReconnect",
    defaultMessage: "Save & connect",
    description: "Primary button label in Settings that saves the gateway settings and reconnects.",
  },
  disconnectReset: {
    id: "wt.disconnectReset",
    defaultMessage: "Disconnect / Reset",
    description: "Secondary button label in Settings that clears saved connection settings and returns to Connect.",
  },
  disconnectedMsg: {
    id: "wt.disconnectedMsg",
    defaultMessage: "Disconnected and cleared local settings.",
    description: "Info message shown after resetting local connection settings.",
  },
  privacyPolicy: {
    id: "wt.privacyPolicy",
    defaultMessage: "Privacy",
    description: "Short footer link label opening the privacy policy. Max ~14 chars.",
  },
  termsOfUse: {
    id: "wt.termsOfUse",
    defaultMessage: "Terms",
    description: "Short footer link label opening the terms of use. Max ~14 chars.",
  },
  setupGuide: {
    id: "wt.setupGuide",
    defaultMessage: "Setup Guide",
    description: "Short footer link label opening the setup documentation. Max ~16 chars.",
  },
  connectionError: {
    id: "wt.connectionError",
    defaultMessage: "Could not reach gateway: {err}",
    description: "Error message shown when fetching context from the gateway fails. {err} is the network or HTTP error string.",
  },
});
