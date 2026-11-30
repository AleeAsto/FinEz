# Revisión de integración y retirada de demo local

Actualización posterior por indicación del usuario: se conservan todas las vistas accesibles con listas vacías explícitas; el proveedor ya no las sustituye por una pantalla de módulo no disponible. Solo el guardado sigue deshabilitado. Se retiró también la recuperación por correo. El estado actual y el mapa de fórmulas están en [PENDIENTES.md](PENDIENTES.md). Los resultados de navegador de la revisión inicial que siguen abajo no constituyen una prueba nueva de las ocho vistas restauradas.

Fecha: 29/11/2026. Base revisada: `develop` remoto, commit `0b09e8c`, integración de `feature/backend`. El usuario pidió revisar y ajustar la integración, y eligió explícitamente quitar los restos de la demo local en vez de crear cuentas ficticias reales.

## Cambios

- Corregida la llave de cierre faltante en `app/(merchant)/negocio/layout.tsx`, que impedía compilar.
- Conservados ServerAccess, AuthGuard y MerchantShell. El proveedor de datos se limita a las ocho vistas que lo necesitan; Configuración, selector, menú y logout no dependen de cargar un workspace financiero.
- Retirados el adaptador local de Auth/administración, sus cuentas y contraseña públicas, la identidad visual de ejemplo sin uso y las semillas/adaptador local del comerciante. Ningún código de aplicación lee ni escribe localStorage/sessionStorage.
- Retiradas las cuatro pruebas de navegador antiguas que requerían cuentas demo y registros locales. Las reemplazan pruebas de navegador de autenticación real y de rechazo de sesiones adulteradas. Se mantienen los casos financieros puros del equipo.
- Renombrado DemoNotice a AccessNotice y eliminados los estilos del selector de cuentas demo. README actualizado para dejar de recomendar credenciales públicas o autorización local.
- Conservados los componentes de clientes, productos, ventas, cobros y el motor de simulación. Su servicio falla explícitamente mientras no exista persistencia real. No devuelve un workspace vacío como si viniera de Supabase ni permite confirmar operaciones locales. El proveedor descarta estados de otro usuario/contexto.

La cuenta global que ya existe en Supabase se conserva, aunque su correo contenga el sufijo de la antigua demo. No se crearon, borraron ni actualizaron identidades, perfiles o negocios durante esta revisión. Tampoco se borraron datos antiguos de los navegadores: la aplicación simplemente dejó de utilizarlos. No se añadió ninguna migración ni se implementaron cálculos o flujos financieros nuevos.

## Verificación ejecutada

| Comprobación | Resultado |
| --- | --- |
| Build Next.js | Correcto tras reparar el layout |
| TypeScript | Correcto |
| ESLint | Correcto |
| Vitest | 11 pruebas, tres archivos: contratos Auth/HTTP, cálculos puros existentes y rechazo de operaciones del comerciante sin backend |
| Navegador sin sesión | Correcto en escritorio y móvil: tooltips, Escape, validación, rechazo CSRF, sesión anónima nula y ausencia de fallback a una sesión local adulterada |
| Navegador con Supabase real | Correcto en escritorio y móvil: login global, API/listado autorizado, sesión después de recargar, otro contexto de navegador sin sesión y logout |

Los primeros intentos de la prueba autenticada confundían el anuncio de navegación accesible de Next.js con un error y usaban el cliente HTTP de Playwright para cookies Secure en loopback. Se corrigieron esos supuestos del test y se verificó la sesión mediante fetch del propio navegador. No se modificó la seguridad de cookies para hacer pasar la prueba. La prueba anónima distingue si el build incluye configuración Supabase; las variables NEXT_PUBLIC se incorporan al compilar y no se eliminan cambiando el entorno de `next start`.

El listado global del proyecto devuelve cero negocios. No se inventan registros para completar las vistas. No se verificaron en navegador rutas de un comerciante real, registro/activación/edición/baja de negocios, recuperación por correo ni acceso de cliente: no se crearon usuarios/datos para esos escenarios. La persistencia financiera real sigue pendiente.

## Ejecutar las pruebas de navegador

Después de `npm run build`, con Playwright/Edge disponibles:

```powershell
node tests/backend-browser.mjs
```

Para `tests/authenticated-browser.mjs`, proporcionar `FINEZ_TEST_EMAIL` y `FINEZ_TEST_PASSWORD` mediante un entorno privado y ejecutar:

```powershell
node tests/authenticated-browser.mjs
```

No hay credenciales predeterminadas; la cuenta debe existir y ser global. El test inicia un servidor Next temporal y usa contextos de navegador aislados. No modifica negocios ni crea identidades, y cierra las sesiones de prueba por logout. Se utilizó Playwright incluido en el runtime de Codex mediante NODE_PATH, sin añadir dependencias al repositorio. No guardar esas variables en archivos versionados.

## Próxima etapa

Conectar los casos de uso del comerciante al modelo acordado mediante autorización de servidor, migraciones y RLS; el motor de presentación por sí solo no resuelve transacciones ni integridad financiera. Mantener los componentes del equipo y sustituir el servicio de indisponibilidad al incorporar un backend real. No reintroducir los adaptadores locales para ocultar una falta de datos o un fallo de Supabase.
