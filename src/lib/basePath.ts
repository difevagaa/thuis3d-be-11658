/**
 * Ruta base de la web. En GitHub Pages sin dominio propio es "/thuis3d-be-11658/";
 * con dominio propio es "/". Se configura en el build (BASE_PATH).
 */
export const BASE_URL: string = import.meta.env.BASE_URL || "/";

/** Convierte "/ruta" en la ruta completa con la base ("/base/ruta") */
export function withBase(path: string): string {
  if (!path.startsWith("/")) return path;
  return BASE_URL.replace(/\/$/, "") + path;
}

/** URL absoluta (para emails de Supabase, enlaces para compartir, etc.) */
export function absoluteUrl(path = "/"): string {
  return window.location.origin + withBase(path);
}
