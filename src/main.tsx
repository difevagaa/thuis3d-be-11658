import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import App from "./App.tsx";
import "./index.css";
import "./styles/responsive-system.css";
import "./styles/mobile-app.css";
import "./i18n/config";

// Tras publicar una versión nueva, una pestaña abierta puede pedir archivos antiguos que
// ya no existen. En ese caso se recarga la página una vez para cargar la versión nueva.
const reloadForNewVersion = () => {
  const key = "thuis3d:chunk-reload";
  const last = Number(sessionStorage.getItem(key) || 0);
  if (Date.now() - last > 30_000) {
    sessionStorage.setItem(key, String(Date.now()));
    window.location.reload();
    return true;
  }
  return false;
};
window.addEventListener("vite:preloadError", (event) => {
  if (reloadForNewVersion()) event.preventDefault();
});

createRoot(document.getElementById("root")!).render(
  <HelmetProvider>
    <App />
  </HelmetProvider>
);
