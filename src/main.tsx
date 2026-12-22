import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import "./i18n";
import { initNative } from "./lib/native";

void initNative()
  .catch((error) => console.error("Démarrage natif incomplet", error))
  .finally(() => createRoot(document.getElementById("root")!).render(<App />));
