import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import "./i18n";
import { initNative } from "./lib/native";
import { registerServiceWorker } from "./lib/serviceWorker";
import { ensureStarterSetup } from "./lib/starter";

registerServiceWorker();

void initNative()
  .catch((error) => console.error("Démarrage natif incomplet", error))
  .finally(() => {
    ensureStarterSetup();
    createRoot(document.getElementById("root")!).render(<App />);
  });
