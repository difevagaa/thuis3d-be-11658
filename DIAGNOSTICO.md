# Diagnóstico Thuis3D.be (11/12/2026, actualizado)

## Estado general
Proyecto grande (≈100.000 líneas, 49 páginas de admin, 24 Edge Functions, 120 migraciones), bien
estructurado y funcional. Los problemas principales estaban en la **calculadora 3D**, archivos
sobrantes y algunos riesgos de seguridad en las funciones de email.

## Limpieza realizada
- 51 archivos eliminados: componentes/hooks/libs sin uso (HeroBanner, Footer antiguo,
  FeaturedProductsCarousel, MediaLibrary, LithophaneOrderCard, AdminDashboard duplicado…),
  19 componentes UI de shadcn sin uso, scripts de parches/diagnóstico (`scripts/`,
  `diagnostic_banner_images.sql`, que además rompía `supabase db push`), `.lovable/`,
  `.github/agents/`, `bun.lock*` (se usa npm).
- 17 dependencias sin uso quitadas de `package.json` y `package-lock.json`
  (embla, vaul, react-day-picker, input-otp, react-hook-form, 8 paquetes radix…).
- Imports muertos eliminados y README reescrito con guía de publicación.

## Calculadora 3D – errores corregidos
1. **Calibraciones reales nunca se aplicaban**: el volumen se guarda en cm³ pero el cálculo lo
   dividía otra vez entre 1000. Corregido.
2. **Los clientes no podían leer las calibraciones** (solo admins por RLS), así que veían otro
   precio que el admin. Nueva migración `20261211120000_public_read_calibration_data.sql`.
3. **Detección de voladizos invertida**: contaba paredes verticales y caras hacia arriba como
   voladizos (un cubo salía "con soportes"). Ahora solo cuenta caras que miran hacia abajo
   más de 45° y que no apoyan en la cama; el volumen de soportes usa la altura real.
4. **Detección automática de soportes estaba desconectada**: ahora se ejecuta al subir el STL y
   el precio incluye soportes cuando hacen falta.
5. Se respeta el interruptor "usar calibraciones" y los factores globales del panel.
6. Las calibraciones solo se usan si la altura de capa coincide (±0,02 mm).
7. Validación de STL: archivos vacíos, planos, abiertos o con NaN dan un mensaje claro en vez
   de precios NaN/0. Mejor detección ASCII/binario.
8. Sin consultas inválidas a la BD antes de elegir material; se liberan URLs temporales.
9. Desglose: coste de material multiplicado por la cantidad (antes era solo por unidad).

## Otras correcciones
- Cotizaciones: el país del perfil (código "BE") no se seleccionaba y se sobrescribía con el
  nombre. Corregido.
- Formulario de contacto del constructor de páginas era simulado: ahora envía el mensaje a los
  administradores (email + notificación).
- `test-email` solo puede usarlo un administrador.

## Fase 1 – Litofanías (rehecho)
Problemas encontrados en el módulo anterior:
- **Ningún pedido de litofanía podía guardarse**: usaba el estado `pending`, que la base de datos rechazaba.
- El pago no reconocía las litofanías (`/pago?lithophany=` no existía) y la página de admin no tenía ruta.
- Solo 39 de las 431 "opciones" anunciadas hacían algo; las formas no coincidían entre vista previa y STL.

Nuevo estudio (`/litofanias`, código en `src/lib/lithophane` y `src/components/lithophane`):
- 25 formas: planas, siluetas (corazón, estrella, círculo, óvalo, hexágono, diamante, nube, arco,
  gótica, media luna), curvas (60°/120°/180°, ondulada) y lámparas 360° (cilindro, hexagonal,
  octogonal, cubo, esfera/luna).
- Ajustes reales de imagen: encuadre, zoom, giro, espejo, brillo, contraste, exposición, gamma,
  sombras/altas luces, nitidez, suavizado, reducción de ruido, ecualización, niveles, viñeta,
  5 estilos rápidos e histograma.
- Texto (fuente, tamaño, posición, letras oscuras/luminosas, banda) y marcos (liso, doble,
  punteado, biselado).
- Litofanía a color CMY + blanco (ZIP con un STL por filamento, alineados).
- Base/soporte con ranura y agujero para LED.
- Vista "encendida" (simulación física de la luz, 4 colores de luz) y visor 3D.
- Consumos: gramos, metros de filamento, horas, kWh; precio desde los costes de la calculadora.
- Descarga del STL (admins; opcional para clientes) y "Añadir al carrito" (sube STL e imagen,
  crea el pedido de litofanía y lo vincula al pedido al pagar). Envío calculado correctamente.
- Admin → Litofanías: pedidos con descarga del STL y ajustes de precio.
- Verificado con pruebas automáticas: las 25 formas (y el modo color) generan mallas cerradas
  y válidas; 150×100 mm a 0,3 mm ≈ 670.000 triángulos en <0,2 s.

## Fase 2 – Tienda, pagos y permisos
Migración `20261211140000_security_hardening.sql`:
- Un cliente podía crear pedidos y facturas marcados como **pagados** desde el navegador. Ahora el
  servidor fuerza `pending`; solo admins o funciones seguras lo cambian.
- **Tarjetas regalo**: cualquier usuario podía crear una tarjeta activa con saldo inventado, y el
  saldo nunca se descontaba al pagar (no tenía permiso), así que era reutilizable. Ahora: compra
  siempre inactiva hasta confirmar pago; canje atómico en el servidor (`redeem_gift_card`).
- **Cupones**: se podían listar todos los códigos (incluidos los de fidelización de otros
  clientes) y el contador de usos no se actualizaba. Ahora se validan por código en el servidor.
- Cualquiera podía añadir líneas a pedidos ajenos y ver facturas/sesiones de invitados: cerrado.
- Los clientes no podían escribir a los administradores ("No hay administradores disponibles"):
  corregido con una función segura.
- La página de cotización ya no muestra al cliente el desglose de costes ni el margen.
- Cotización 3D: nuevo panel de consumos (gramos, metros, horas, kWh, soportes).

## Pendiente / recomendaciones (requieren tu acción)
1. **Funciones de email abiertas** (`send-*-email`, `verify_jwt=false`): cualquiera con la clave
   pública puede enviar correos desde tu dominio. Los triggers de la BD las llaman con la clave
   *anon*, por eso no se cerraron (romperían los emails). Solución: guardar la *service role key*
   en Supabase Vault, usarla en los triggers y después activar el helper
   `supabase/functions/_shared/security.ts` en cada función.
2. Hay migraciones antiguas que apuntan a otros proyectos Supabase
   (`wcnkdrepxlmndkmikxul`, `kvmgikqyjqtmdkscqdcc`); las últimas ya usan el actual. Verifica en
   SQL Editor que las funciones `send_*_async` usan `ljygreayxxpsdmncwzia`.
3. El precio de la cotización se calcula en el navegador: el admin debe revisarlo antes de
   aprobar (ya es así en el flujo).
4. Tras publicar, calibra con 3–5 piezas reales para que tiempos y gramos sean precisos.
5. Los precios de la tienda se siguen calculando en el navegador. El admin debe comprobar el
   importe recibido antes de enviar. Paso siguiente recomendado: un checkout en el servidor
   (Edge Function) que recalcule precios, cupones y envío.
6. `redeem_loyalty_reward` recibe el id de usuario como parámetro: revisar que compruebe
   `auth.uid()`.
7. No pude compilar aquí ni en tu ordenador (npm bloqueado por la red); el primer
   `npm ci && npm run build` en GitHub Actions es la verificación final.
