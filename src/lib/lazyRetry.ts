import { lazy, type ComponentType } from "react";

const KEY = "thuis3d:chunk-reload";

/**
 * Como React.lazy, pero a prueba de fallos de carga:
 * 1) si falla la descarga del archivo de la página (red lenta o cortada), lo reintenta;
 * 2) si sigue fallando porque se publicó una versión nueva, recarga la web una vez
 *    (sin mostrar "Algo salió mal").
 */
export function lazyRetry<T extends ComponentType<any>>(factory: () => Promise<{ default: T }>) {
  return lazy(async () => {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        return await factory();
      } catch (error) {
        if (attempt < 2) {
          await new Promise((r) => setTimeout(r, 400 * (attempt + 1)));
          continue;
        }
        const last = Number(sessionStorage.getItem(KEY) || 0);
        if (Date.now() - last > 30_000) {
          sessionStorage.setItem(KEY, String(Date.now()));
          window.location.reload();
          // Mientras recarga, no mostrar nada
          return new Promise<{ default: T }>(() => {});
        }
        throw error;
      }
    }
    throw new Error("unreachable");
  });
}
