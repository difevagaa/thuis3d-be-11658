# Thuis3D.be

Tienda online y servicio de impresión 3D: catálogo, carrito, calculadora 3D de presupuestos (STL),
litofanías, tarjetas regalo, fidelización, blog, constructor de páginas y panel de administración.

**Tecnología:** Vite + React + TypeScript + Tailwind/shadcn · Supabase (BD, Auth, Storage, Edge Functions) · Three.js

## Desarrollo local

```sh
npm ci          # instala dependencias (Node 20+)
npm run dev     # http://localhost:8080
npm run build   # genera dist/
```

Variables (ya incluidas en `.env`, la clave publicable de Supabase es pública por diseño):

```
VITE_SUPABASE_URL=...
VITE_SUPABASE_PUBLISHABLE_KEY=...
VITE_SUPABASE_PROJECT_ID=...
```

## Publicación (GitHub Pages + Cloudflare)

1. Sube el código a un repositorio de GitHub (rama `main`).
2. GitHub → **Settings → Pages → Source: GitHub Actions**. Cada push a `main` ejecuta
   `.github/workflows/deploy.yml` (compila y publica `dist/`).
3. **Custom domain:** `thuis3d.be` (el archivo `CNAME` ya lo contiene) y marca **Enforce HTTPS**.
4. Cloudflare DNS:

   | Tipo | Nombre | Contenido |
   |------|--------|-----------|
   | A | @ | 185.199.108.153 |
   | A | @ | 185.199.109.153 |
   | A | @ | 185.199.110.153 |
   | A | @ | 185.199.111.153 |
   | CNAME | www | `<tu-usuario>.github.io` |

   SSL/TLS en modo **Full** (nunca *Flexible*), TLS mínimo 1.2.

## Supabase (backend)

```sh
npm i -g supabase
supabase login
supabase link --project-ref fejdelxnmuwsebkzlqci
supabase db push                 # aplica migraciones pendientes
supabase functions deploy        # despliega todas las Edge Functions
```

Secretos necesarios (Supabase → Edge Functions → Secrets): `RESEND_API_KEY` (emails) y, si usas
el chat IA, la clave del proveedor que use `ai-chat`.

## Calculadora 3D

- Análisis del STL en el navegador (`src/lib/stlAnalyzer.ts`): volumen, orientación óptima,
  voladizos/soportes, tiempo, peso y precio.
- Configuración en **Admin → Calculadora** y calibración con piezas reales en **Admin → Calibración**
  (sube el mismo STL que laminaste e introduce el tiempo y gramos del laminador).
- Factores de calibración ideales: 0.95x–1.2x. Se rechazan valores < 0.5x o > 2.0x.

Ver `DIAGNOSTICO.md` para el estado del proyecto y los cambios realizados.
