# FinEz — Estado y pendientes reales

Actualización: 29/11/2026. Implementación del backend basada en `FinEz.erd`, el informe adjunto `SI642_2026-20_Grupo5_NombreDelProyecto (4).pdf`, §§6.1, 6.3 y 6.4, y el enunciado. Esta revisión sustituye el estado anterior de listas vacías y guardado deshabilitado.

### Actualización posterior: interfaz de topes

- El usuario informa que ya aplicó las migraciones; el bloqueo remoto descrito más abajo corresponde a la revisión anterior y no se ha vuelto a comprobar en esta tarea.
- Implementada la gestión global en `/admin/topes`: registro por moneda/vigencia, fuente obligatoria, porcentaje TEA y máximo moratorio automático (15 % del máximo compensatorio), más historial y estados de vigencia.
- Implementada consulta de solo lectura para negocios en Configuración. La API y PostgreSQL mantienen la autorización global de escritura y el rechazo de vigencias superpuestas.
- No se cargaron topes ni datos remotos. Sigue pendiente registrar los valores y fuentes correspondientes, verificar el recorrido autenticado en Supabase, activar/verificar Cron y revisar el formulario del cliente.

### Actualización posterior: cuentas de cliente por DNI

- Implementados búsqueda por DNI, alta/reutilización de cuenta, credenciales provisionales, cambio obligatorio antes del acceso financiero y selector lateral de negocios. Las fichas antiguas sin cuenta se habilitan desde Detalle. Una ficha sin ventas, pagos ni cortes puede eliminarse conservando la identidad personal.
- Requiere aplicar `202611290006_customer_accounts.sql`. No se aplicó ni se probó en remoto, ni se crearon cuentas en esta tarea. Compilación, tipos y lint correctos; el usuario realizará el recorrido manual. No se añadieron pruebas ni infraestructura de navegador por petición del usuario.
- La verificación de identidad es presencial por la tienda. Los correos de clientes nuevos se confirman internamente al crear la cuenta; no se envían invitaciones. Los casos antiguos ambiguos o con correo existente sin DNI requieren revisión global. La recuperación de contraseña sigue fuera de alcance.

## Implementado y probado localmente

Actualización de catálogo: formulario con código opcional, marca, descripción, proveedor e imagen mediante URL HTTPS validada. Vista previa y miniaturas con respaldo para imágenes no disponibles. Backend existente reutilizado, incluidos lectura y borrado de valores opcionales. Carga de archivos no implementada; el requisito admite URL validada. Pruebas de interfaz con respuestas ficticias, pendiente comprobación autenticada contra Supabase.

| Área | Resultado |
| --- | --- |
| Modelo de datos | Cuatro migraciones nuevas, posteriores a identidad. Once tablas adicionales del ERD; quince tablas propias en total. Se conservan nombres, columnas, precisión decimal y referencias a Auth. No se recrea `auth.users`. |
| Clientes | Alta/edición y baja lógica; DNI obligatorio de ocho dígitos único por tienda. Condiciones históricas versionadas, defaults copiados y moneda PEN/USD. |
| Condiciones | Tasas nominales/efectivas originales, periodo y capitalización; equivalencias TEA/TED/TEM. Límite positivo, plazo 1–36, corte/pago 1–30 distintos y hora de corte en Lima. |
| Topes | `rate_cap` por moneda y vigencia, exclusión de periodos superpuestos, fuente obligatoria y mantenimiento global. Tope moratorio igual al 15% del compensatorio según la regla académica del informe. Se validan ambas TEA al guardar condiciones y al contratar una venta; no se siembran topes reales ficticios. |
| Catálogo | CRUD mediante API, baja lógica, precios contado/lista numéricos, modalidades y campos de descripción, marca, proveedor e imagen HTTPS. |
| Ventas | Recálculo de servidor sobre precio al contado, inicial, gracia capitalizada, francés, cuotas y ajuste final. Lectura de precios autorizados, snapshots, tope, moneda y bloqueo transaccional del cupo. Reintentos con el mismo UUID no duplican contratos. |
| Cobros | Liquidación de todas las obligaciones exigibles a la fecha; mora y compensatorio de atraso por obligación. Rechazo de parciales, excedentes, fechas futuras y retroactividad contradictoria. Imputación global mora → compensatorio → capital y liberación solo de capital. Transacción e idempotencia. |
| Cortes | Snapshots originales inmutables, arrastres identificados, catch-up y unicidad por cliente/mes. Reconstrucción según pagos efectivos y condiciones históricas. Función de trabajo programado y script para Cron, pendientes de activar en remoto. |
| Seguridad | RLS en todas las tablas financieras, FK compuestas, contratos inmutables y escrituras solo mediante RPC autorizadas. El global no recibe acceso financiero general. |
| Portal | Consulta de ficha propia y movimientos; alta/reutilización por DNI desde Clientes con comprobación presencial de la tienda, contraseña provisional solo para cuentas nuevas y cambio obligatorio. Selector lateral para múltiples negocios. La API previa de códigos se mantiene por compatibilidad. |
| Integración web | El servicio del comerciante lee y guarda mediante `/api/finance`; no usa listas locales como sustituto de la DB. Listados muestran snapshots persistidos. Dashboard y Cobros separan monedas. Precio contado y hora de compra ajustados al nuevo informe. |
| Alta global | Finalización verificada en servidor: coteja solicitud/identidad originales, completa activación pendiente y no reactiva bajas posteriores al reintentar. |

## Bloqueo de puesta en marcha remota

La comprobación **de solo lectura** `node scripts/check-financial-backend.mjs` devolvió HTTP 401 para las quince tablas: la clave configurada fue rechazada. Eso **no demuestra que falten tablas**; impide comprobar su existencia. No se aplicaron migraciones, no se registraron topes ni se modificaron cuentas o negocios remotos. No se cambiaron las variables locales del usuario.

Orden de puesta en marcha:

1. Corregir URL y claves del proyecto en `.env.local`, con valores del mismo Supabase. Mantener las claves privadas fuera del repositorio.
2. Autenticarse/vincular la CLI al proyecto del equipo, revisar `migration list` y `db push --remote --dry-run`; aplicar las migraciones pendientes con `db push --remote`. No hacer reset ni ejecutar el bootstrap de pruebas en remoto.
3. Habilitar la integración Cron en Supabase y ejecutar `supabase/setup_statement_cron.sql` si la migración se aplicó antes de habilitarla. Revisar `cron.job_run_details` y probar recuperación de ejecuciones omitidas.
4. El administrador global registra topes vigentes y su fuente verificada mediante la API `rate_cap`. Los valores del PDF solo están en fixtures de pruebas aisladas.
5. Con cuentas autorizadas, probar CRUD, venta, corte, cobro, recarga e historial en el Supabase del equipo. Ejecutar las pruebas autenticadas con credenciales por entorno.

Contrato de API y despliegue: [BACKEND_FINANCIERO.md](BACKEND_FINANCIERO.md).

## Pendientes de producto e integración

| Prioridad | Pendiente | Situación concreta |
| --- | --- | --- |
| P0 despliegue | Credenciales y migraciones remotas | Bloqueo HTTP 401 descrito arriba; la verificación local no equivale a despliegue. |
| P0 despliegue | Topes reales y Cron | Código y script listos; falta fuente vigente, alta de topes, activación del job y evidencia de ejecución remota. |
| P0 integración | Recorridos autenticados reales | Faltan pruebas de escritura con cuentas del equipo y aislamiento sobre Supabase real. No se crearon datos de negocio remotos para esta revisión. |
| P0 política Auth | Registro sin envío de correos | La recuperación por correo sigue retirada; `signUp` y confirmación de registro permanecen. Decidir/configurar la política de confirmación del proyecto sin permitir que el registro público active negocios. No se alteró Auth remoto. |
| P1 interfaz | Variables completas del backend | La API soporta nominal/efectiva, periodos, capitalización, moneda, hora de corte, defaults y atributos completos del catálogo. Los formularios actuales todavía necesitan controles para todas esas variables; el editor actual de cliente mantiene sus tasas originales si no se modifican y permite editarlas como TEA. |
| P0 integración | Alta y acceso de clientes | Flujo por DNI implementado; aplicar migración 006 y verificar manualmente cliente nuevo, cuenta reutilizada, primer ingreso y cambio de negocio. No se vinculan cuentas por correo ni fichas antiguas automáticamente. |
| P1 interfaz | Configuración y Mi cuenta | API de defaults lista; conectar los controles visuales de defaults y edición de perfil. No afirmar que Configuración ya permite editar todos los parámetros. |
| P1 calidad | Ayudas y revisión visual autenticada | Completar ayudas por campo de las vistas existentes y verificar los nuevos listados/portal con datos reales en escritorio y móvil. |
| Entrega | Evidencias y documentación académica | Completar responsable y porcentaje real de IA, video, capturas e informe final. |

## Decisiones y diferencias explícitas

- El **informe (4)** corrige la antigua discrepancia de precios: principal = suma de importes al contado − inicial. El precio de lista se conserva como referencia y snapshot; no reemplaza al contado ni se cobra como otro interés.
- Se aplica 30E/360 y HALF_UP; tasas originales como fracciones. Backend transaccional con funciones puras de PostgreSQL `numeric`, 50 decimales de trabajo para potencias; equivalencias persistidas con la escala del ERD. Decimal.js a 40 dígitos se usa en validación y previsualización. El navegador no decide los totales persistidos.
- Las compras hasta el instante exacto de corte pertenecen al mismo ciclo. Días inexistentes se limitan al último día calendario. No se suman treinta días reales para vencer cuotas.
- Las condiciones anteriores y contratos nunca se reescriben. Cambio de moneda requiere no tener obligaciones pendientes; cambios de calendario requieren no tener obligaciones pendientes ni corte del mes ya cerrado. Se permite reducir el límite; eso no libera deuda ni autoriza ventas por encima del disponible.
- El cobro ordinario comprende todas las obligaciones vencidas/exigibles a la fecha efectiva, sin incluir cuotas futuras. No se implementa prepago: el informe lo menciona, pero sigue fuera del MVP acordado en REQUISITOS/AGENTS. Tampoco se implementan Reportes, audit_log, inventario, impuestos, pasarela de pagos, exportaciones nuevas ni recuperación de contraseña.

## Evidencia de esta revisión

- Build de producción, TypeScript y ESLint: correctos.
- Vitest: 17 pruebas, cuatro archivos, incluyendo los dos escenarios recalculados y protección del código de vinculación.
- PostgreSQL 18 temporal: cinco migraciones completas, pruebas de identidad y financieras. Casos A/B, CRUD, defaults no retroactivos, versionado, RLS, rol global sin acceso financiero, snapshots/catch-up/idempotencia, límite, parciales, doble cobro, hora exacta/posterior al corte, tasa cero y protección de historia.
- Conexiones PostgreSQL independientes: dos ventas de 60 con límite 100 producen una venta; dos cobros para esa deuda producen un cobro y asignaciones por 60. Repetir su clave conserva el resultado.
- Edge headless escritorio/móvil: login, ayudas existentes, ausencia de fallback local, rechazo CSRF y rechazo de escrituras financieras/vinculación anónimas. Sin escribir en Supabase.
- No ejecutadas: pruebas autenticadas del comerciante/cliente sobre remoto, despliegue, pg_cron real ni cambios de configuración Auth.
