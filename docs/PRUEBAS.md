# Comprobaciones de la primera etapa

## Actualización 29/11/2026: ayudas de autenticación

`tests/auth.mjs` comprueba que cada input/select visible de login, registro personal, negocio y recuperación tiene una ayuda no vacía y vinculada con `aria-describedby`, accesible mediante un icono «i». Verifica apertura por hover y teclado, cierre con Escape y disponibilidad al aparecer errores. Un contexto con pantalla táctil emulada comprueba apertura al tocar, cierre al tocar fuera y posición dentro del ancho de pantalla. Build, TypeScript, ESLint y las pruebas de autenticación y navegación pasan; revisadas capturas de escritorio y móvil. El servidor y los navegadores temporales se cierran al finalizar.

Sin pruebas financieras ni dependencias nuevas. `navigation.mjs` comprueba comportamiento real de la aplicación con Playwright y Edge en modo headless. Requiere un servidor activo y que el paquete `playwright` sea resoluble, desde una instalación disponible o mediante `NODE_PATH`. También admite Chrome con `PLAYWRIGHT_CHANNEL=chrome`.

```powershell
npm run dev
# En otra terminal con Playwright disponible:
node tests/navigation.mjs
```

Variables opcionales: `BASE_URL` (por defecto `http://127.0.0.1:3000`), `PLAYWRIGHT_CHANNEL` (por defecto `msedge`), `SCREENSHOT_DIR` (directorio de capturas). En el entorno de Codex se usa el paquete Playwright del runtime incluido, sin modificar package.json ni el lockfile.

El script usa el resolvedor de Node para localizar Playwright mediante `NODE_PATH`. La persistencia del layout se verifica comparando las referencias a los nodos DOM del sidebar y del header antes y después de navegar.

Comprueba: redirección raíz; seis enlaces reales; título y ruta activa; identidad de los nodos DOM del header y sidebar entre navegaciones; acceso directo a las seis URLs; separación de las referencias de roles; ausencia de Reportes, búsqueda y formularios; cierre de sesión deshabilitado; SVG descargados, cargados y con geometría original; navegación móvil y cierre por Escape; ausencia de desbordamiento horizontal y errores de JavaScript.

Resultado 28/11/2026: aprobado contra `npm run start` en puerto temporal 3100 después de un build correcto. Revisadas las capturas de escritorio 1280 × 800 y móvil 390 × 844. También se confirmó el arranque de `npm run dev` en 127.0.0.1:3000. La revisión visual detectó un icono blanco del comercio sobre el header claro; se reemplazó por el SVG del slot correcto de Figma antes de la comprobación final.

Comprobaciones de código: `npm run build`, `npx tsc --noEmit`, `npm run lint` y `git diff --check`. No hay tests Vitest en esta etapa: los casos de negocio se incorporarán con su implementación.

