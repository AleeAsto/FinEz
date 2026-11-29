# Revisión del login

Actualización posterior (29/11/2026): esta revisión describe la demo original. La composición productiva ya apunta a rutas Supabase SSR; se conserva el adaptador demo únicamente como referencia sin importarlo desde la aplicación. El selector de contextos, RLS y migración están implementados y probados localmente según [SUPABASE.md](SUPABASE.md). Auth remoto/correo permanecen sin verificar porque aún no existe proyecto Supabase.

Fecha: 29/11/2026. Revisión del commit `e3ae689` (`feat: iam views and mock users`) frente a los requisitos y la retroalimentación del profesor. Se conserva el código del compañero; esta revisión no conecta Supabase ni modifica la implementación del login.

## Resultado

El flujo funciona como demostración local. No equivale a autenticación ni autorización reales, y su propia interfaz/README lo advierten. No encontré fallos bloqueantes en los recorridos de demostración ejecutados. El incumplimiento inicial de ayuda por campo se corrigió el 29/11/2026 a petición del usuario; las decisiones de integración con datos reales siguen pendientes.

## Hallazgo corregido tras la revisión

### P2 — Ayuda electrónica en cada campo

Estado actual: corregido. Login, ambos pasos del registro y recuperación incluyen un icono «i» junto a cada etiqueta, incluidos selectores y casillas. A petición del usuario, la ayuda se muestra en un tooltip al pasar el cursor, enfocar el botón con teclado o tocarlo en móvil; se cierra con Escape, al salir, al tocar fuera o al desplazar la pantalla. `Field` y `PasswordField` exigen una ayuda en sus props y conservan su asociación mediante `aria-describedby` aunque aparezcan errores. Se verificaron asociaciones, apertura/cierre y límites de pantalla en navegador. Se conserva a continuación la descripción del hallazgo original.

Ubicación: `modules/auth/presentation/auth-ui.tsx`, líneas 30–38; llamadas en `login-form.tsx` y `registration-form.tsx`.

`Field` solo muestra ayuda cuando recibe `hint`; de lo contrario queda únicamente etiqueta, placeholder y, tras un envío inválido, un error. La contraseña del login no recibe ayuda; tampoco la reciben nombres, apellidos, correo, teléfono, nombre comercial, razón social o dirección en el registro. Giro comercial usa un select aparte sin ayuda permanente. El texto sobre requisitos de contraseña en registro está fuera de los campos y no se vincula a sus controles mediante `aria-describedby`.

El enunciado y la retroalimentación requieren ayuda electrónica en cada campo, incluso los no financieros. Agregar una explicación breve o ayuda accesible por control, también para recuperación, confirmación y consentimiento. Un error de validación o un placeholder no sustituye esa ayuda. En `Field`, conservar la referencia de ayuda junto con la de error cuando ambos existan.

## Límites conocidos de la demostración

Estos puntos están advertidos por el código y el README; no se presentan como vulnerabilidades nuevas de un sistema productivo ya terminado.

- Las sesiones y los roles se leen de `localStorage`/`sessionStorage` en `demo-auth-service.ts`, líneas 73–79; `AuthGuard` solo controla presentación en `auth-provider.tsx`, líneas 51–60. Un usuario puede modificar esos valores. No conectar operaciones reales a este control: verificar identidad, permisos y pertenencia en servidor y RLS.
- Las solicitudes y verificadores PBKDF2 son locales. El registro no llega al administrador global y no existe aprobación real. Las credenciales definitivas y la recuperación corresponden a Supabase Auth; no trasladar los verificadores locales a tablas públicas.
- `AuthUser` contiene un único `role` y `storeId`; `AuthSession` tiene un único `store`. Sirve para las tres cuentas demo, pero no modela los contextos permitidos de una persona en varios negocios o como comerciante y cliente. Antes de conectar el backend, diferenciar identidad, contextos autorizados y contexto seleccionado. El ERD propuesto incluye `store_memberships` y asociaciones de clientes por negocio. No basta con sustituir el adaptador para dar por completado ese requisito.
- `SYSTEM_ADMIN`/`STORE_ADMIN` son los nombres del prototipo; equivalen a `GLOBAL_ADMIN`/`MERCHANT` en requisitos. Elegir una convención consistente en la integración. El rol global no debe depender de una tienda.
- Registrar una tienda siempre como pendiente y no permitir elegir rol global es correcto para el flujo propuesto. RUC opcional y moneda inicial PEN son decisiones de esta demostración; normalizar ausencia de RUC a NULL y admitir las monedas pactadas al implementar el dominio.

## Aspectos correctos comprobados

- Formularios y esquemas de validación separados del adaptador de demostración.
- Login por identificadores demo admitidos y redirección diferenciada por perfil.
- Registro en dos pasos, conservación al retroceder, confirmación de contraseña y errores.
- Administrador global con tienda NULL; el registro público fija STORE_ADMIN y PENDING_APPROVAL.
- Contraseña de registro fuera del almacenamiento en texto plano; no confundir su verificador local con un sistema de autenticación definitivo.
- Recuperación indica que no se envió correo, en lugar de mostrar éxito ficticio.
- Sesiones temporales/persistentes, cierre de sesión y rechazo de sesiones mal formadas en los recorridos probados.
- Menú y header persistentes, seis rutas del comerciante y adaptación móvil sin errores de JavaScript en las pruebas ejecutadas.

## Validación ejecutada

| Comprobación | Resultado |
| --- | --- |
| `npm run build` | Correcto |
| `npm run lint` | Correcto |
| `npx tsc --noEmit` | Correcto |
| `node tests/auth.mjs` | Correcto |
| `node tests/navigation.mjs` | Correcto |

Pruebas de navegador con el build de producción, servidor temporal en 127.0.0.1:3100 y Edge headless. Se utilizó Playwright del runtime disponible sin instalar dependencias ni modificar el lockfile; contextos de navegador aislados. El servidor temporal y el navegador se cerraron al terminar. No se comprobó autenticación Supabase, correo, RLS ni aislamiento de datos reales porque aún no existen en esta implementación. Tampoco se realizó una nueva comparación píxel a píxel con Figma.

## Organización del repositorio

El commit también añadió una copia completa de documentación en `docs/docs/` y artefactos de trabajo en `tmp/`. Se dejan intactos por pertenecer al avance del compañero. Conviene acordar una única ubicación de documentación y qué capturas conservar; esta observación no afecta el resultado funcional de la demo.
