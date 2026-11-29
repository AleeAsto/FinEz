# FinEz

## Probar en local

Necesitas Node.js 24. Abre una terminal en la carpeta del proyecto y ejecuta:

Si tienes el servidor abierto, detenlo primero con `Ctrl + C` antes de ejecutar `npm ci`.

```powershell
npm ci
npm run dev
```

Abre [http://localhost:3000](http://localhost:3000) en tu navegador. Para detener el servidor, presiona `Ctrl + C` en la terminal.

Las siguientes veces solo necesitas ejecutar:

```powershell
npm run dev
```

## Rutas disponibles

| Espacio | Rutas |
| --- | --- |
| Administrador del negocio | `/negocio/inicio`, `/negocio/clientes`, `/negocio/ventas`, `/negocio/cobros`, `/negocio/productos`, `/negocio/configuracion` |
| Autenticación de referencia | `/login`, `/registro` |
| Administración global de referencia | `/admin/negocios` |
| Portal de referencia | `/portal` |

`/negocio` redirige a Inicio; `/admin` redirige a Negocios registrados. Las rutas de roles son referencias visuales públicas: todavía no hay sesiones, permisos ni RLS. No deben considerarse autorización implementada.

## Arquitectura y archivos

Monolito modular de tres capas, adaptado a la estructura `app/` existente, sin trasladar todo a `src/` ni cambiar aliases o configuración. Los route groups no agregan segmentos a las URLs; `negocio`, `admin` y `portal` sí los agregan.

```text
app/
  layout.tsx, globals.css, page.tsx
  (merchant)/negocio/
    layout.tsx, page.tsx
    inicio/page.tsx, clientes/page.tsx, ventas/page.tsx
    cobros/page.tsx, productos/page.tsx, configuracion/page.tsx
  (auth)/layout.tsx, login/page.tsx, registro/page.tsx
  (admin)/admin/layout.tsx, page.tsx, negocios/page.tsx
  (customer)/portal/layout.tsx, page.tsx
components/
  layouts/
    merchant-shell.tsx, sidebar.tsx, header.tsx
    navigation.tsx, business-selector.tsx, reference-shell.tsx
  ui/
    brand.tsx, figma-icon.tsx, module-page.tsx, module-placeholder.tsx
modules/
  businesses/presentation/navigation.ts, preview-context.ts
lib/navigation.ts
types/navigation.ts
tests/navigation.mjs
public/figma/                         # 10 SVG originales descargados
docs/                                # Arquitectura, diseño, pruebas y pendientes
```

- Presentación: App Router, layouts por espacio y componentes comunes. Sidebar y header pertenecen a un único layout persistente de negocio. Los títulos y placeholders permanecen como Server Components; el shell interactivo administra el menú móvil y la navegación usa `usePathname`.
- Aplicación/dominio, motor financiero y persistencia: pendientes documentados en [docs/PENDIENTES.md](docs/PENDIENTES.md). Sus carpetas se incorporarán cuando exista código real.
- Compartidos: tipos en `types/`, utilidades en `lib/`, pruebas de integración visual en `tests/`.

La configuración de Next.js, Tailwind, TypeScript, package.json y package-lock.json se conserva. No se hacen commits ni push.

## Verificación

```powershell
npm run build
npx tsc --noEmit
npm run lint
```

Las instrucciones y resultados de las pruebas de navegador están en [docs/PRUEBAS.md](docs/PRUEBAS.md).
