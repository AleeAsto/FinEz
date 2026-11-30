# FinEz — Estado y pendientes reales

## Semilla de demostración de Helados Ale

Corrección posterior con evidencia del usuario: SQL en el chat para cinco ventas vencidas por Akane/Xian, únicamente si siguen sin operaciones y con una única condición inicial. Amplía la vigencia inicial sin cambiar tasas/límites/calendario, crea ventas mediante el motor y cortes propios. Si ya se ejecutó el lote de quince ventas, aborta sin cambios. Verificado en PostgreSQL temporal; no ejecutado por el agente en Supabase.

Ampliación solicitada: SQL entregado en el chat para quince ventas de fecha actual entre Akane Tendo y Xian Pu (DNI 00000003/00000004), con reparto aleatorio 8/7 y cantidades 1–2. Respeta el calendario y no genera vencimientos retroactivos. Validado en PostgreSQL 18 temporal; ejecución por el usuario pendiente, sin escrituras remotas del agente.

29/11/2026. Script de demostración entregado únicamente en el chat por petición del usuario; retirado el archivo de `supabase/seeds`. Dos fichas ficticias, Eli Shane y Wario, sin cuenta de portal, ventas de Helado de fresa/mango con precios existentes, cronogramas y cortes exclusivos de estas fichas. Un vencimiento de hace 7 días y otro dentro de 3 (ajuste de día 31). Requiere negocio/productos activos, pago único habilitado, defaults y topes vigentes; conserva tasas y límite configurados. El script base se validó en PostgreSQL 18 temporal con migraciones 001–010, fecha actual y cambios de mes. No ejecutado en Supabase; queda al usuario ejecutarlo si desea estos datos de prueba.

## Diseño de selectores

29/11/2026. Estilo unificado de controles y opciones, con foco visible, estados deshabilitados y selector de negocio reorganizado. Se conserva la variante compacta del portal. Verificado en Edge escritorio/móvil con API aislada; navegadores sin `base-select` conservan su lista nativa. No requiere migración.

Ajuste solicitado: desplegable alineado al borde y ancho del recuadro, con la misma tonalidad azul clara. El negocio activo permanece en el control y se oculta de las opciones; sin alternativas se deshabilita el cambio. Verificada la actualización de opciones al cambiar de contexto en escritorio y móvil con HTTP aislado.


## Ajuste de formularios: cierre mediante X

29/11/2026. Los formularios modales compartidos ya no se cierran al pulsar Escape ni al hacer clic fuera o en un espacio vacío del diálogo. El cierre manual se hace con la X; se conservan cierres automáticos tras guardar correctamente. El menú móvil es independiente. No requiere migración. Verificado con los componentes reales y HTTP aislado en escritorio y móvil: Escape y clic fuera conservan el borrador, y la X lo cierra.


## Diagnóstico actual: alta de cliente bloqueada por clave administrativa

29/11/2026. Comprobación remota de solo lectura, sin consultar filas de clientes: la clave pública responde HTTP 200 en Auth; la clave privada configurada en `SUPABASE_SECRET_KEY` devuelve HTTP 401 con `Invalid API key` tanto en Auth como en REST. Por tanto, no se pudo comprobar el esquema con esa clave. No atribuir este error a las tasas de la captura ni a una migración faltante sin más evidencia.

- Corregido el mensaje genérico: una clave API rechazada se identifica como problema de conexión/configuración, no de datos financieros.
- Pendiente del responsable del proyecto: configurar en `.env.local` una clave privada válida del mismo proyecto que la URL y reiniciar Next.js; si se usa un despliegue, actualizar también su entorno privado y desplegar de nuevo.
- Mantener abierto el formulario y reintentar tras resolver la configuración para conservar la clave de solicitud. No borrar cuentas ni crear otra con el mismo correo para intentar resolverlo.
- Se retiraron valores de credenciales de `.env.example`, que vuelve a ser una plantilla. No se modificó `.env.local`, ninguna cuenta, contraseña ni datos remotos. No se verificó una nueva alta autenticada.


Actualización: 29/11/2026. Implementación del backend basada en `FinEz.erd`, el informe adjunto `SI642_2026-20_Grupo5_NombreDelProyecto (4).pdf`, §§6.1, 6.3 y 6.4, y el enunciado. Esta revisión sustituye el estado anterior de listas vacías y guardado deshabilitado.

## Actualización: flujos del administrador de negocio completados en código

29/11/2026. El usuario aprobó la propuesta de trece flujos de la revisión anterior y pidió implementarlos manteniendo la estructura del proyecto. Se reutilizaron las referencias de los 16 frames del comerciante revisados individualmente y el informe actual (5), de 55 páginas. Se conservan el motor financiero, las capas, la API financiera y el aislamiento por negocio.

| Flujo y activador | Resultado implementado |
| --- | --- |
| Configuración → Mis negocios | Tarjetas reales, datos/estados, selección de contexto autorizado, edición comercial y solicitud adicional pendiente de habilitación global. Se omiten membresías revocadas; el comerciante no activa ni da de baja establecimientos. |
| Configuración → Condiciones de crédito → Guardar condiciones | Lectura y escritura de la plantilla completa mediante `store_defaults`; moneda, límite, máximo de cuotas y calendario. Descartar restaura lo guardado. Solo afecta nuevas fichas. |
| Configuración → Tasas de interés | Editor compartido nominal/efectiva, porcentaje, periodo y capitalización independientes, equivalencias TEA/TEM/TED y consulta de topes. El servidor valida vigencia y máximos al guardar. Las dos pestañas comparten una plantilla y un guardado completo. |
| Configuración → Mi cuenta → Guardar datos personales | Nombres, apellidos y teléfono propios; correo de consulta. Refresco de la sesión sin exponer modificación de roles o identidad ajena. |
| Mi cuenta → Actualizar contraseña | Contraseña actual, nueva y confirmación; validación, comprobación con Auth y cierre de otras sesiones. Si el cierre falla después del cambio se informa que la contraseña sí cambió. No es recuperación por correo. |
| Clientes → Nuevo cliente → Buscar DNI / Editar | Se mantiene alta/reutilización por DNI, identidad presencial y contraseña provisional solo para cuentas nuevas. Se cargan defaults reales y se editan condiciones completas; sin plantilla se exige completar el límite. Una búsqueda de ficha existente conserva sus propias condiciones. |
| Clientes → Detalle → Compras / Obligaciones / Listados / Pagos | Cuenta corriente con movimientos del cliente y navegación a contrato, cronograma, corte, liquidación y recibo. Diálogos anidados con identificadores accesibles únicos. |
| Clientes → Inactivos / Activar / Desactivar / Habilitar acceso | Filtro explícito de inactivos y recorridos existentes conservados. Se mantiene eliminación exclusiva de fichas sin movimientos, protección de historia y credenciales existentes. |
| Productos y servicios → Nuevo / Editar | Código, descripción, marca, proveedor e imagen HTTPS, junto con precios y modalidades existentes. Permite limpiar campos opcionales; valida lista ≥ contado y alguna modalidad habilitada. |
| Inicio o Ventas → Nueva venta → Registrar / Historial → Ver venta | Cantidades de hasta tres decimales, ayudas, moneda y capitalización correctas. Confirmación con código persistido y acceso al contrato; detalle con fecha/hora y condiciones históricas. Pago único no depende del número seleccionado para cuotas. |
| Ventas → Listados de pago al corte → Ver detalle | Filtros por cliente, periodo y estado; snapshot con artículos, cuota, días/tasas y atrasos separados. Liquidación del servidor por fecha, diferenciada del original, con acceso a venta y cobro contextual. |
| Cobros → Cobrar / Registrar cobro desde cliente o listado | Liquidación del servidor de todas las obligaciones exigibles; desglose por obligación. Rechazo de parciales/excedentes y futuras según MVP. Confirmación con recibo generado por servidor y capital liberado; se retira el número editable ignorado por backend. |
| Cobros → Historial de pagos → Ver detalle / Cliente → Pagos | Recibo interno con referencia, medio, moneda, fecha, obligaciones e imputaciones. Se distingue compensatorio ordinario/de atraso; capital liberado separado del importe total. |

### Migración necesaria y estado remoto

- Nueva migración: `supabase/migrations/202611290009_merchant_workflows.sql`. Agrega RPC autorizadas de negocios propios y perfil, y enriquece el workspace con condiciones históricas de ventas y asignaciones de pagos. No cambia fórmulas ni contratos existentes.
- **Aplicar la 009 en el Supabase del equipo antes de usar los nuevos flujos.** Verificar también que 006–008 estén aplicadas. Esta tarea no ejecutó migraciones, cambios de contraseña ni escrituras de negocio remotas.
- La lectura remota anónima del build se comprobó en las pruebas de acceso, sin cuentas. No se verificaron edición autenticada de perfil/negocio, creación de clientes, ventas, cobros, topes vigentes o Cron reales en esta tarea.
- El 401 documentado más abajo corresponde a una comprobación anterior y no acredita el estado actual de las claves ni del esquema. El usuario informó antes que había aplicado migraciones; no sustituye verificar el conjunto actual hasta la 009.

### Comprobaciones de esta implementación

- `npm run build`: correcto con Turbopack; incluye TypeScript. Un fallo inicial al iniciar su proceso CSS se resolvió regenerando únicamente `.next/build` y `.next/cache`; no se cambió el bundler ni la configuración del proyecto.
- `npx tsc --noEmit` y `npm run lint`: correctos. `git diff --check`: correcto.
- `npx vitest run`: 23 pruebas en cinco archivos; incluye perfil sin privilegios, validación de cambio de contraseña, pago único/cantidades de tres decimales e idempotencia del cobro tras fallo de lectura.
- `node tests/database.mjs` con PostgreSQL 18 temporal: nueve migraciones, casos A/B, historia, cortes, RLS y concurrencia correctos. Nuevos casos de edición propia, rechazo entre tiendas/global sin membresía, ausencia de elevación de privilegios y exclusión de membresías revocadas.
- `node tests/merchant-workflows-browser.mjs`: componentes reales, HTTP aislado, escritorio 1280×900 y móvil 390×844. Configuración, guardado de defaults, tasas nominales, perfil, contraseña, alta por DNI con defaults, edición, inactivos, detalles anidados, catálogo, venta decimal, corte y recibo. No es una prueba integrada de Supabase Auth/DB. Capturas revisadas en `tmp/merchant-workflows/`.
- `node tests/backend-browser.mjs`: build de producción sin sesión, escritorio/móvil; ayudas, validaciones, ausencia de fallback local y rechazo de origen ajeno/escrituras anónimas, incluidas las APIs nuevas.
- Corregidos durante la revisión: diálogos con IDs repetidos, ayudas cerradas que un selector CSS volvía visibles y campo de cantidad demasiado angosto para decimales. Se actualizó el recorrido de lectura `tests/merchant-browser.mjs` para el alta por DNI y el nuevo título de Configuración; no se ejecutó contra cuentas remotas.

### Histórico: interfaz de topes (anterior a esta implementación)

- El usuario informa que ya aplicó las migraciones; el bloqueo remoto descrito más abajo corresponde a la revisión anterior y no se ha vuelto a comprobar en esta tarea.
- Implementada la gestión global en `/admin/topes`: registro por moneda/vigencia, fuente obligatoria, porcentaje TEA y máximo moratorio automático (15 % del máximo compensatorio), más historial y estados de vigencia.
- Implementada consulta de solo lectura para negocios en Configuración. La API y PostgreSQL mantienen la autorización global de escritura y el rechazo de vigencias superpuestas.
- No se cargaron topes ni datos remotos. Sigue pendiente registrar los valores y fuentes correspondientes, verificar el recorrido autenticado en Supabase, activar/verificar Cron y revisar el formulario del cliente.

### Histórico: cuentas de cliente por DNI (anterior a esta implementación)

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

## Comprobación remota anterior y puesta en marcha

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
| P0 despliegue | Migraciones remotas | Aplicar 009 y verificar historial 001–009. El 401 descrito arriba es histórico; no se revalidaron credenciales autenticadas en esta tarea. |
| P0 despliegue | Topes reales y Cron | Código y script listos; falta fuente vigente, alta de topes, activación del job y evidencia de ejecución remota. |
| P0 integración | Recorridos autenticados reales | Faltan pruebas de escritura con cuentas del equipo y aislamiento sobre Supabase real. No se crearon datos de negocio remotos para esta revisión. |
| P0 política Auth | Registro sin envío de correos | La recuperación por correo sigue retirada; `signUp` y confirmación de registro permanecen. Decidir/configurar la política de confirmación del proyecto sin permitir que el registro público active negocios. No se alteró Auth remoto. |
| P0 integración | Formularios completos y consultas | Implementados controles completos de condiciones/catálogo y detalles financieros; pendientes recorridos autenticados con datos reales después de aplicar 009. |
| P0 integración | Alta y acceso de clientes | Flujo por DNI implementado; verificar migraciones 006–009 y probar manualmente cliente nuevo, cuenta reutilizada, primer ingreso y cambio de negocio. No se vinculan cuentas por correo ni fichas antiguas automáticamente. |
| P0 integración | Configuración y Mi cuenta | Interfaz y APIs implementadas; aplicar 009 y comprobar lectura/escritura, permisos y cambio de contraseña reales. |
| P1 calidad | Ayudas y revisión visual autenticada | Ayudas completadas y UI del comerciante verificada con HTTP aislado; pendiente revisión autenticada de comerciante/portal con datos reales en escritorio y móvil. |
| Entrega | Evidencias y documentación académica | Completar responsable y porcentaje real de IA, video, capturas e informe final. |

## Decisiones y diferencias explícitas

- El **informe (4)** corrige la antigua discrepancia de precios: principal = suma de importes al contado − inicial. El precio de lista se conserva como referencia y snapshot; no reemplaza al contado ni se cobra como otro interés.
- Se aplica 30E/360 y HALF_UP; tasas originales como fracciones. Backend transaccional con funciones puras de PostgreSQL `numeric`, 50 decimales de trabajo para potencias; equivalencias persistidas con la escala del ERD. Decimal.js a 40 dígitos se usa en validación y previsualización. El navegador no decide los totales persistidos.
- Las compras hasta el instante exacto de corte pertenecen al mismo ciclo. Días inexistentes se limitan al último día calendario. No se suman treinta días reales para vencer cuotas.
- Las condiciones anteriores y contratos nunca se reescriben. Cambio de moneda requiere no tener obligaciones pendientes; cambios de calendario requieren no tener obligaciones pendientes ni corte del mes ya cerrado. Se permite reducir el límite; eso no libera deuda ni autoriza ventas por encima del disponible.
- El cobro ordinario comprende todas las obligaciones vencidas/exigibles a la fecha efectiva, sin incluir cuotas futuras. No se implementa prepago: el informe lo menciona, pero sigue fuera del MVP acordado en REQUISITOS/AGENTS. Tampoco se implementan Reportes, audit_log, inventario, impuestos, pasarela de pagos, exportaciones nuevas ni recuperación de contraseña.

## Evidencia de la implementación financiera anterior

- Build de producción, TypeScript y ESLint: correctos.
- Vitest: 17 pruebas, cuatro archivos, incluyendo los dos escenarios recalculados y protección del código de vinculación.
- PostgreSQL 18 temporal: cinco migraciones completas, pruebas de identidad y financieras. Casos A/B, CRUD, defaults no retroactivos, versionado, RLS, rol global sin acceso financiero, snapshots/catch-up/idempotencia, límite, parciales, doble cobro, hora exacta/posterior al corte, tasa cero y protección de historia.
- Conexiones PostgreSQL independientes: dos ventas de 60 con límite 100 producen una venta; dos cobros para esa deuda producen un cobro y asignaciones por 60. Repetir su clave conserva el resultado.
- Edge headless escritorio/móvil: login, ayudas existentes, ausencia de fallback local, rechazo CSRF y rechazo de escrituras financieras/vinculación anónimas. Sin escribir en Supabase.
- No ejecutadas: pruebas autenticadas del comerciante/cliente sobre remoto, despliegue, pg_cron real ni cambios de configuración Auth.
