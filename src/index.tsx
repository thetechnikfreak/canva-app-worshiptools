import { AppI18nProvider } from "@canva/app-i18n-kit";
import { prepareDesignEditor } from "@canva/intents/design";
import { createRoot } from "react-dom/client";
import { App } from "./app";
import { MESSAGES_DE } from "./messages.de";

function handleIntlError(err: { code?: string; descriptor?: { id?: string | number } }): void {
  if (
    err?.code === "MISSING_TRANSLATION" &&
    typeof err.descriptor?.id === "string" &&
    Object.prototype.hasOwnProperty.call(MESSAGES_DE, err.descriptor.id)
  ) {
    return;
  }
  console.error(err);
}

function render(): void {
  const rootEl = document.getElementById("root") ?? document.body.firstElementChild;
  if (!rootEl) {
    throw new Error("Could not locate root mount element for Canva app.");
  }
  const root = createRoot(rootEl);
  root.render(
    <AppI18nProvider onError={handleIntlError}>
      <App />
    </AppI18nProvider>,
  );
}

prepareDesignEditor({ render });
