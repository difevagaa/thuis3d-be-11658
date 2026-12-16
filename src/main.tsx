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

// El navegador puede guardar en caché la página principal hasta 10 minutos (GitHub Pages).
// Comprobamos si hay una versión publicada más nueva y, si la hay, cargamos la nueva al momento.
async function checkForNewVersion() {
  try {
    const current = document.querySelector<HTMLScriptElement>('script[type="module"][src*="/assets/index-"]')?.src;
    if (!current) return; // modo desarrollo
    const res = await fetch(`${import.meta.env.BASE_URL}index.html?_=${Date.now()}`, { cache: "no-store" });
    const latest = (await res.text()).match(/assets\/index-[\w-]+\.js/)?.[0];
    if (latest && !current.endsWith(latest)) {
      const key = "thuis3d:version-reload";
      if (Date.now() - Number(sessionStorage.getItem(key) || 0) > 60_000) {
        sessionStorage.setItem(key, String(Date.now()));
        const url = new URL(window.location.href);
        url.searchParams.set("_v", String(Date.now()));
        window.location.replace(url.toString());
      }
    }
  } catch {
    /* sin conexión: se intentará más tarde */
  }
}
checkForNewVersion();
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") checkForNewVersion(); });
setInterval(checkForNewVersion, 5 * 60 * 1000);

createRoot(document.getElementById("root")!).render(
  <HelmetProvider>
    <App />
  </HelmetProvider>
);
