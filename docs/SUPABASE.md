# Supabase: etapa de identidad y establecimientos

Última comprobación (29/11/2026): con autorización explícita del usuario se restableció la contraseña de su cuenta existente mediante la API administrativa. El login real por contraseña fue exitoso; el perfil existe, está ACTIVE, tiene `is_global_admin=true` y `access_contexts()` devuelve SYSTEM_ADMIN. Se cerró solo la sesión de diagnóstico y se retiró el campo temporal de contraseña de `.env.local`. Esto verifica Auth/perfil/contexto por API, no todavía todo el recorrido de navegador ni los flujos de negocios.

Actualización posterior del diagnóstico (29/11/2026): ya existe una cuenta Auth con correo confirmado. La consulta administrativa del perfil devuelve 403/42501 por falta de permiso de tabla para esa clave; no se pudo confirmar el rol global por esta vía. Se corrigió el mensaje de login que antes trataba cualquier error Auth como contraseña incorrecta. Pendiente de reintento con las credenciales del usuario; no se ha verificado un inicio de sesión exitoso.

Estado actualizado tras configurar `.env.local` (29/11/2026): el proyecto remoto ya existe. Se comprobó Auth HTTP 200, proveedor de correo habilitado, confirmación de correo requerida y aceptación de la clave administrativa, sin imprimir claves ni datos personales. Las consultas GET de las cuatro tablas devolvieron HTTP 404/PGRST205: todavía falta aplicar la migración. Auth no tiene usuarios. `.env.local` está ignorado por Git. Las verificaciones históricas y limitaciones descritas más abajo corresponden a la implementación previa a esta configuración; aún no se probaron login ni sesiones contra este proyecto.

## Decisiones previas a la migración (29/11/2026)

Se implementa únicamente el subconjunto `user`, `store`, `store_memberships` y `customer` del ERD. Las tablas financieras y `rate_cap` se difieren. `auth.users` sigue siendo gestionada por Supabase. El perfil no contiene correo ni contraseña: el correo autorizado se obtiene de Auth.

Ajustes al diseño antes de aplicar SQL: `store.registration_key` UUID único identifica reintentos de altas; `activated_at` y `deactivated_at` conservan la última transición además de `reviewed_at`. Membresías pendientes pasan a activas al habilitar la tienda; una baja de tienda conserva las membresías y bloquea el contexto administrador por el estado de tienda. Los clientes verificados conservan consulta histórica de tiendas inactivas, nunca pendientes. `customer.user_id` solo se establece por operación interna con evidencia de verificación: ninguna ruta pública permite vincularlo ni usa coincidencias de correo.

La creación de una identidad ejecuta un trigger transaccional que crea perfil, primer negocio y membresía. Un error revierte también el alta Auth. El registro público siempre queda pendiente, sin privilegios de metadata. El alta global usa la API administrativa solo en servidor y metadata administrativa protegida para autorizar al responsable del alta; el trigger vuelve a comprobar su privilegio en PostgreSQL. No se vincula una identidad existente por correo ni se cambia su contraseña. Los reintentos del alta global se resuelven con la clave de solicitud del negocio ya creado.

Los roles del prototipo se mantienen en los DTO: SYSTEM_ADMIN, STORE_ADMIN y CUSTOMER. La identidad tiene una lista de contextos y una selección por cookie HttpOnly sin autoridad propia: cada acceso vuelve a contrastar esa selección con las relaciones vigentes. El global tiene contexto independiente de tienda.

## Estado de inspección

Árbol Git limpio al iniciar. Dependencias Supabase SSR/JS ya instaladas; sin cambios de stack o lockfile. Sin archivos `.env*`, carpeta vinculada Supabase ni herramienta Supabase en los conectores de esta sesión. CLI Supabase, Docker y psql ausentes del PATH; después se encontró PostgreSQL 18 en `C:/Program Files/PostgreSQL/18/bin`. El usuario confirmó que todavía no existe proyecto Supabase. Los adaptadores demo, sus credenciales y pruebas antiguas se conservan como referencia histórica, sin importarlos desde la aplicación productiva ni migrar sus datos.

## Crear el proyecto y conectar este repositorio

Todo el backend HTTP permanece en `app/api` del mismo Next.js. Supabase proporciona Auth, PostgreSQL y su API con RLS; no se crea otro repositorio ni otro servidor de aplicación.

1. Ingresar en el [Dashboard de Supabase](https://supabase.com/dashboard), crear o seleccionar la organización del equipo y elegir **New project**. Asignar nombre FinEz, una contraseña fuerte de base de datos guardada fuera del repositorio y una región apropiada para el equipo. Esperar a que termine el aprovisionamiento. Anotar el **Project Ref** de la URL del Dashboard. No usar una cuenta demo como administrador real.
2. En **Connect** copiar la Project URL. En **Settings → API Keys** copiar la clave **publishable** (`sb_publishable_…`) y crear/copiar una clave **secret** (`sb_secret_…`) para el servidor. La contraseña de PostgreSQL y la clave secret son diferentes. La aplicación no necesita una conexión PostgreSQL directa ni guardar su contraseña en `.env.local`.
3. Desde la raíz de FinEz, crear el archivo local y editarlo directamente:

   ```powershell
   Copy-Item .env.example .env.local
   ```

   ```dotenv
   NEXT_PUBLIC_SUPABASE_URL=https://TU_PROJECT_REF.supabase.co
   NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=TU_CLAVE_PUBLISHABLE
   SUPABASE_SECRET_KEY=TU_CLAVE_SECRET_SOLO_SERVIDOR
   APP_URL=http://localhost:3000
   ```

   `.env.local` ya está ignorado por Git. Solo las dos variables `NEXT_PUBLIC_` son públicas. La secret se importa únicamente desde el adaptador `server-only` y es necesaria para el alta global de identidades nuevas. El resto de consultas usa la sesión del usuario y RLS. No poner la secret en variables públicas ni enviarla al chat.
4. Aplicar la migración versionada mediante la CLI, desde este mismo repositorio. `npx` ejecuta la herramienta sin añadirla a las dependencias de FinEz:

   ```powershell
   npx supabase init
   npx supabase login
   npx supabase link --project-ref TU_PROJECT_REF
   npx supabase db push --remote --dry-run
   npx supabase db push --remote
   npx supabase migration list
   ```

   `init` genera la configuración local, no otro repositorio. Ejecutarlo solo una vez; no reemplazar una configuración que otro integrante ya haya generado. La CLI pedirá las credenciales de conexión que necesite. Coordinar que una sola persona despliegue migraciones. No ejecutar resets contra una base compartida. No copiar además el SQL en el editor: eso omite el historial de migraciones y puede impedir posteriores `db push`. Archivo inicial: `supabase/migrations/202611290001_identity_stores.sql`. No aplicar `tests/database-bootstrap.sql` al proyecto: es exclusivamente una simulación de las interfaces de Auth para pruebas PostgreSQL aisladas.
5. En **Authentication → URL Configuration**, establecer **Site URL** en `http://localhost:3000`; añadir `http://localhost:3000/auth/confirm` a Redirect URLs. Si se usa otro puerto, actualizar también `APP_URL`. Para despliegue, usar el origen HTTPS real en ambos lugares. En el proveedor Email habilitar email/contraseña y **Confirm email**. No deshabilitar la confirmación como solución a problemas de correo.
6. En **Authentication → Email Templates**, configurar los enlaces de los correos:

   Confirm sign up:

   ```html
   <a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email">Confirmar correo</a>
   ```

   Reset password:

   ```html
   <a href="{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery">Actualizar contraseña</a>
   ```

   El endpoint verifica el token en el servidor, establece cookies y usa destinos fijos. Recuperación abre `/actualizar-clave`, permite establecer la contraseña y cierra las sesiones mediante Supabase. Verificar entrega de correos y configurar SMTP del proyecto si los destinatarios/límites del proveedor por defecto no sirven para la demostración. No se verificó entrega externa en esta etapa.
7. Crear el administrador global de forma interna: **Authentication → Users → Add user → Create new user**, con un correo real bajo control del equipo y una contraseña segura. Confirmar internamente esa identidad según el procedimiento del equipo. Copiar su UUID. El trigger ya habrá creado el perfil. En SQL Editor ejecutar únicamente esta operación interna de datos, sustituyendo el UUID:

   ```sql
   update public."user"
   set is_global_admin = true, updated_at = now()
   where user_id = 'UUID_DE_LA_IDENTIDAD_GLOBAL'::uuid;
   ```

   El global no necesita membresía ni negocio. Nunca se acepta ese privilegio desde formularios ni metadata pública. Esta asignación manual interna no debe añadirse a una semilla pública.
8. Arrancar FinEz y entrar con el correo del global:

   ```powershell
   npm run dev
   ```

   Abrir [FinEz local](http://localhost:3000). Reiniciar Next.js después de cambiar `.env.local`. El login real es por correo: DNI/RUC del prototipo ya no son credenciales. El alta global crea únicamente responsables nuevos, con contraseña inicial indicada por el administrador y confirmación interna; nunca modifica una identidad ya existente. El responsable puede cambiarla usando recuperación. Para agregar otro negocio a una identidad existente, esa persona usa **Registrar otro negocio** en `/acceso` o **Configuración → Mis negocios y accesos**; la solicitud queda pendiente.

Referencias verificadas: [claves de API](https://supabase.com/docs/guides/getting-started/api-keys), [migraciones](https://supabase.com/docs/guides/deployment/database-migrations), [SSR para Next.js](https://supabase.com/docs/guides/auth/server-side/creating-a-client), [plantillas de correo](https://supabase.com/docs/guides/auth/auth-email-templates).

## Seguridad, estados y reintentos

- El servidor usa `getUser()` para verificar la identidad y consulta el perfil y `access_contexts()` en cada acceso. `getSession()` se consulta después únicamente para la caducidad informativa. No se transmite el token al cliente. `proxy.ts` propaga la renovación de cookies tanto al request como a la respuesta. Con Cache Components se usan límites Suspense y no cachés compartidas para datos de sesión; APIs con `private, no-store`.
- Las cookies de Auth y de contexto son HttpOnly, SameSite=Lax y Secure en producción. **Mantener sesión** controla persistencia de cookies, sin inventar una duración de autorización: Supabase determina vigencia y renovación. Sin marcarlo son cookies de sesión, sujetas a la restauración del navegador. Las pestañas comparten cookies y se actualizan al recibir cierre de sesión, enfocar o verificar periódicamente. Contextos de navegador independientes requieren sus propios logins.
- Las mutaciones HTTP comprueban Origin, validan Zod y autorizan en servidor. PostgreSQL aplica RLS y las RPC privilegiadas vuelven a comprobar identidad/rol/pertenencia/estados. No hay permisos directos de escritura para anon/authenticated ni posibilidad de cambiar `is_global_admin` o `customer.user_id` desde el navegador. El global puede administrar establecimientos y perfiles responsables, sin permiso general de lectura de fichas de clientes.
- El registro público incluye el primer negocio en metadata de alta: el trigger crea todas las relaciones o revierte el alta. No vuelve a ejecutarse al editar metadata y no copia roles suministrados por el usuario. Un fallo de correo/red puede dejar un alta ya confirmada en el servidor: antes de repetir, comprobar correo e intentar login/recuperación. Las respuestas de cuentas existentes de Auth no se interpretan como una nueva solicitud creada.
- Altas globales y solicitudes adicionales reutilizan un UUID durante reintentos con los mismos datos en la pantalla abierta. `registration_key` único evita duplicados, incluso si la respuesta se pierde. Al recargar se pierde esa clave local de intento: verificar el listado antes de volver a registrar. Correo y RUC únicos impiden nuevas identidades/tiendas duplicadas; el formulario muestra el error sin vincular silenciosamente cuentas.
- Bajas lógicas conservan perfiles, tiendas, membresías y fichas. Activación habilita membresías pendientes, no reactiva membresías revocadas individualmente. Un administrador de negocio necesita perfil activo, membresía activa y tienda activa. El cliente necesita perfil y vínculo activos; puede consultar tiendas activas/inactivas, nunca pendientes. No existe CRUD de clientes en esta etapa ni mecanismo público de vinculación. Los vínculos presentes deben provisionarse internamente con evidencia de control de la identidad; nunca por coincidencia del correo de contacto.
- La interfaz anterior, layouts, menús, ayudas y formularios se conservan con textos reales. Se agregan solo el selector operativo, el estado sin contextos, solicitud adicional y cambio de contraseña. Se corrigieron ayudas faltantes en diálogos administrativos. Ningún fallo recupera datos demo.

## Verificación reproducible y límites

Ejecutado en esta etapa:

| Comprobación | Resultado |
| --- | --- |
| `npm run build` | Correcto, Next.js 16.4.6, sin variables Supabase |
| `npx tsc --noEmit` | Correcto |
| `npm run lint` | Correcto, sin advertencias al cierre |
| `npx vitest run` | 4 pruebas de contratos/errores/Origin correctas |
| `node tests/database.mjs` con PostgreSQL 18 | Migración y pruebas SQL correctas en base temporal eliminada al terminar |
| `node tests/backend-browser.mjs` | Edge headless escritorio/móvil: tooltip teclado/Escape, recarga sin confiar en localStorage adulterado, sin cuentas demo, error explícito de backend y rechazo CSRF |

Para las pruebas SQL, proporcionar `TEST_PG_BIN` si los binarios no están en PATH, por ejemplo en PowerShell:

```powershell
$env:TEST_PG_BIN='C:/Program Files/PostgreSQL/18/bin'
node tests/database.mjs
```

El runner crea un clúster efímero propio en el directorio temporal, enlazado solo a loopback, con puerto libre, y lo detiene/elimina al finalizar. Prueba RLS con roles anon/authenticated y una implementación de prueba de `auth.uid()` basada en claim. No ejecuta el servicio Supabase Auth. Incluye rollback de identidad/perfil ante RUC duplicado, rechazo de metadata de rol, revisor inválido, alta global, reintentos, solicitudes visibles para global, edición, activación/baja, varias tiendas por identidad, ambos roles en una tienda, perfiles/membresías inactivos, aislamiento entre usuarios/negocios y correo compartido sin vínculo. No usar este bootstrap en un proyecto real.

El navegador requiere Playwright/Edge disponibles; se utilizó Playwright del runtime de Codex mediante `NODE_PATH`, sin instalar dependencias ni alterar el lockfile. `tests/auth.mjs`, `tests/admin.mjs` y `tests/navigation.mjs` siguen siendo pruebas históricas de la demo con credenciales y almacenamiento locales: no son criterios de aceptación de Supabase y no se ejecutaron como pruebas de la integración real.

Pendiente de ejecutar tras crear/configurar el proyecto:

1. Aplicar migración mediante CLI y verificar sus políticas/RPC en Supabase.
2. Dos perfiles de navegador independientes: global y comerciante. Registro público, recepción/confirmación de correo, solicitud pendiente visible para global, activación y login del comerciante. Comprobar desde ambos perfiles que la misma tienda persiste después de recargar.
3. Editar, desactivar, comprobar que una sesión abierta pierde contexto administrador y las APIs rechazan acceso; reactivar. Probar logout, recarga y nueva entrada, con y sin mantener sesión.
4. Solicitar otro negocio desde la identidad existente, activarlo y cambiar contextos. Provisionar internamente un vínculo de cliente verificado para probar navegación al portal y doble rol. No vincular por correo.
5. Probar URLs/API directas y acceso por REST con JWT de otro usuario: ningún acceso cruzado, ni elevación de rol/pertenencia. Repetir las pruebas SQL de políticas contra el entorno Supabase de ensayo si se adapta el harness sin recrear `auth.users`.
6. Recuperar contraseña desde el correo, establecerla y comprobar login con nueva clave, rechazo de la anterior y cierre de sesiones. Comprobar token vencido/usado y entrega SMTP.

No se verificaron Auth Supabase remoto, cookies con sesiones reales, persistencia de solicitudes desde dos navegadores autenticados, entrega/confirmación de correo ni recuperación completa externa: el proyecto todavía no existe. No se afirma lo contrario. No se implementaron finanzas, clientes CRUD, Reportes, `audit_log` ni interfaz de topes.
