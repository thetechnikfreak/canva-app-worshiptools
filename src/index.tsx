import { AppI18nProvider } from "@canva/app-i18n-kit";
import { prepareDesignEditor } from "@canva/intents/design";
import { createRoot } from "react-dom/client";
import { App } from "./app";

function render(): void {
  const rootEl = document.getElementById("root") ?? document.body.firstElementChild;
  if (!rootEl) {
    throw new Error("Could not locate root mount element for Canva app.");
  }
  const root = createRoot(rootEl);
  root.render(
    <AppI18nProvider>
      <App />
    </AppI18nProvider>,
  );
}

prepareDesignEditor({ render });
