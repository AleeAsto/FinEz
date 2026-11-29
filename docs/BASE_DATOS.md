# Diseño de base de datos de FinEz

Actualización 29/11/2026: [FinEz.erd](FinEz.erd) mantiene el modelo completo. Las migraciones 001–005 implementan las quince tablas propias, RLS y servicios financieros. La verificación local de PostgreSQL pasó; la inspección remota devolvió HTTP 401, por lo que no se confirma aquí su aplicación en Supabase. Contrato, reglas y evidencia: [BACKEND_FINANCIERO.md](BACKEND_FINANCIERO.md). Las secciones históricas de diseño que siguen explican decisiones previas; el estado vigente y pendientes están en [PENDIENTES.md](PENDIENTES.md).

El informe adjunto (4), §6.1, sustituye la política provisional: precio contado como base de principal, días 1–30 y máximo 36 cuotas. El backend conserva las columnas y tipos del ERD; añade las restricciones operativas, índices de exclusión, funciones y permisos que el editor no representa.

## Abrir el diagrama

En VS Code, abrir `docs/FinEz.erd` con **ERD Editor** de `dineug` (extensión instalada: `dineug.vuerd-vscode` 4.3.1). Si aparece el JSON, usar «Reopen Editor With…» y elegir ERD Editor. El archivo contiene el formato nativo 3.0.0, posiciones editables, tipos, claves primarias, nulabilidad, relaciones simples/compuestas e índices.

El documento se validó contra el [esquema oficial de ERD Editor](https://raw.githubusercontent.com/dineug/erd-editor/main/json-schema/schema.json). También se cargó con el propio motor de la extensión instalada: conservó las 16 entidades, 217 columnas, 28 relaciones y 23 índices al abrir y serializar, y permitió generar SQL. Esa exportación sirve para inspección; no es una migración ejecutable lista para Supabase.

## Entidades

| Entidad | Finalidad |
| --- | --- |
| `auth.users` | Referencia externa a identidades de Supabase Auth; no recrear esta tabla |
| `user` | Datos personales, estado y privilegio global interno, sin tienda obligatoria |
| `store` | Establecimientos, responsables del alta/revisión y estado pendiente/activo/inactivo |
| `store_memberships` | Relación N:M entre negocios y administradores; rol/estado por negocio |
| `store_defaults` | Condiciones por defecto para nuevos clientes del establecimiento |
| `customer` | Fichas por negocio y vínculo opcional, verificado, a una identidad de portal |
| `credit_conditions` | Versiones históricas de moneda, límite, plazo, corte/pago y las dos tasas pactadas |
| `product_service` | Catálogo, dos precios numéricos, marca, unidad, proveedor, imagen y modalidades |
| `credit_sale` | Contratos de ventas, versión de condiciones, precios/base, gracia y resultados históricos |
| `credit_sale_item` | Líneas vendidas y datos/precios históricos del artículo |
| `payment_schedule` | Obligaciones de pago único o cuotas francesas; importes contractuales y vencimientos |
| `payment_statement` | Listados originales inmutables al corte, uno por cliente/mes de corte |
| `statement_item` | Obligaciones referenciadas con sus importes al corte y tipo ciclo/atraso |
| `payment` | Registro manual del importe total recibido, fecha efectiva, medio y operador |
| `payment_allocations` | Distribución por obligación y concepto: mora, compensatorios y capital |
| `rate_cap` | Topes compensatorio y moratorio por moneda/vigencia, fuente y administrador que los registró |

No se crean tablas de contraseñas, sesiones locales, Reportes, inventario, impuestos, pagos online o exportaciones. Las invitaciones y recuperación se delegarán a Supabase Auth y a flujos verificados; conocer el correo no autoriza vincular una ficha de cliente.

## Nombres conservados de la propuesta anterior

Se recuperan `rate_cap`, `store`, `user`, `customer`, `product_service`, `credit_sale`, `credit_sale_item`, `payment_schedule`, `payment_statement`, `statement_item` y `payment`. Las entidades adicionales conservan nombres descriptivos para las responsabilidades separadas: `store_memberships`, `store_defaults`, `credit_conditions` y `payment_allocations`.

`user` es el perfil público que antes se llamó `profiles`: conserva su PK `user_id`, enlazada a `auth.users.id`. No contiene contraseñas ni una tienda/rol únicos. En SQL PostgreSQL se debe referenciar como `public."user"`, con comillas, porque `USER` es una palabra reservada. `auth.users` mantiene su nombre real de Supabase y sigue siendo una entidad externa gestionada; no se renombra ni se recrea. La propuesta contiene 15 tablas propias y esa referencia externa.

`payment_statement` y `statement_item` recuperan los nombres anteriores manteniendo snapshots inmutables y referencias a obligaciones. `payment` conserva sus imputaciones detalladas en `payment_allocations`; el cambio de nombre no convierte la relación con listados en 1:1. `audit_log` no forma parte del alcance acordado.

## Topes de tasas

La retroalimentación del profesor, página 3 de `Grupo_5_7691 (1).pdf`, observa que falta la validación del tope de tasa. Se añade `rate_cap` como decisión técnica para satisfacer esa validación; el profesor no exigió una tabla con ese nombre.

Campos: `id`, `currency`, `valid_from`, `valid_until`, `max_compensatory_tea`, `max_moratory_tea`, `source_url`, `source_reference`, `published_at`, `created_by` y `created_at`. Ambos máximos se guardan como fracciones TEA con `numeric(30,20)`, separados de las tasas que pacta cada cliente. No se cargan valores ficticios ni se copian cifras del informe como vigentes. El administrador global registrará los valores y su fuente oficial.

Cada versión de `credit_conditions` incorpora `rate_cap_id` y `cap_validated_at` para conservar el tope usado al validar sus tasas. `credit_sale` incorpora los mismos campos para registrar la validación de un nuevo contrato, incluso si las condiciones del cliente se crearon antes de un cambio de topes. El servidor convierte las tasas pactadas a TEA antes de compararlas por separado con los máximos correspondientes; un exceso rechaza la operación sin modificar silenciosamente la tasa pactada.

Las FK compuestas `(rate_cap_id,currency)` apuntan a `rate_cap(id,currency)`, por lo que no se puede referenciar un tope de otra moneda. La fecha local de `cap_validated_at` en America/Lima debe estar dentro de la vigencia, con inicio inclusivo y fin exclusivo: `[valid_from,valid_until)`. Esta comprobación temporal y la comparación de tasas requieren validación de servidor/DB; la FK por sí sola no las resuelve.

Al cambiar los topes se agrega una nueva vigencia, conservando la anterior y las referencias de contratos existentes. No se reescriben las tasas de ventas anteriores. No se permiten intervalos superpuestos por moneda ni editar/eliminar un tope ya utilizado. `store_defaults` sigue siendo una plantilla: sus tasas se validan al generar condiciones o ventas, sin convertir el tope histórico de una configuración en autorización para contratos futuros.

Los máximos son globales por moneda/vigencia, sin `store_id`. Solo el administrador global puede mantenerlos; los servicios autorizados de condiciones/ventas pueden consultarlos. La política aplicable a cada operación deberá contrastarse con la fuente oficial al implementar; este diseño no certifica cumplimiento legal ni conecta una API del BCRP.

## Identidad y roles

Una identidad de Supabase puede tener varias membresías y varias asociaciones verificadas a fichas de cliente. La sesión podrá elegir un contexto autorizado sin duplicar cuentas ni conceder permisos por un valor recibido del navegador.

- Administrador global: `user.is_global_admin`, asignado solo por operaciones internas; no tiene `store_id` obligatorio. Equivale a SYSTEM_ADMIN en el prototipo.
- Administrador del negocio: membresía STORE_ADMIN activa, equivalente a MERCHANT en requisitos. Puede gestionar varios negocios autorizados.
- Cliente: `customer.user_id` vinculado mediante verificación. Solo puede consultar sus propias fichas y operaciones; no registra pagos.
- Registro público: identidad/perfil más establecimiento y membresía pendientes. La activación global habilita la operación; no se autoriza al solicitante a modificar su estado o rol global.

RUC obligatorio, numérico de 11 dígitos y único por establecimiento. La migración `202611290010_required_store_ruc.sql` exige este dato en nuevas filas y actualizaciones; conserva los registros anteriores sin RUC para corregirlos con su dato real. La identidad oficial de cliente es única dentro de tienda, no entre tiendas. El correo de login pertenece a Supabase; el correo de contacto de una ficha no implica acceso al portal.

## Condiciones y trazabilidad

`store_defaults` se copia al crear las condiciones del cliente. Cambiar defaults no modifica condiciones existentes. Un cambio pactado crea una nueva versión de `credit_conditions`; las ventas referencian la versión inmutable original. Solo se permite cerrar su vigencia (`valid_until`), no reescribir sus términos.

Cada versión guarda las tasas compensatoria y moratoria por separado, con tipo nominal/efectiva, valor original, periodo y capitalización cuando corresponde. La venta conserva además sus equivalencias y versión del cálculo. Los importes de la simulación de alta precisión se guardan como strings en `calculation_snapshot`, separados de los importes contractuales redondeados.

Las líneas vendidas preservan nombre, descripción, unidad, marca/proveedor y ambos precios además del precio aplicado. El catálogo se da de baja lógicamente; las operaciones conservan sus referencias. `price_basis` deja explícito si se usó contado o lista: sigue pendiente confirmar la política provisional documentada en REGLAS_FINANCIERAS, sin fijarla como criterio legal ni deducirla de Figma.

No se guarda un saldo disponible independiente. Se deriva del límite y del capital comprometido pendiente, con gracia capitalizada para cuotas según la convención provisional. Al pagar se libera únicamente capital. Los estados materializados de venta/cuota, si se usan, se actualizan en la misma transacción que sus imputaciones.

## Precisión y fechas

- Dinero contractual: `numeric(18,2)`; cantidades: `numeric(12,3)`.
- Tasas originales como fracciones: `numeric(24,16)`; equivalencias y tasas diarias: `numeric(30,20)`. Mostrar al menos siete decimales; no usar float ni porcentajes enteros para calcular.
- Instantes: `timestamptz`; vencimientos y fechas efectivas: `date`; hora de corte: `time`, interpretada en America/Lima.
- Días pactados 1–31, limitados al último día real del mes; es una elección de diseño conforme a las reglas provisionales, no una fórmula que sume 30 días de calendario. Pago distinto del corte.
- La convención de cómputo, el precio base y el redondeo se versionan; no se toman cifras de los ejemplos del informe como resultados comprobados.

## Aislamiento e integridad

Las FK compuestas incorporan tienda y, para obligaciones, cliente. Por ejemplo, `payment_allocations(payment_id,store_id,customer_id)` apunta a `payment(id,store_id,customer_id)` y `(schedule_id,store_id,customer_id)` a `payment_schedule(id,store_id,customer_id)`. Así no se puede imputar un pago a una obligación de otro cliente o negocio. Las ventas y líneas también vinculan cliente, condiciones y productos de su tienda.

Los índices únicos de alcance soportan esas FK. Otras unicidades impiden duplicar documento dentro del negocio, código de venta/cobro, línea de venta, cuota por venta, listado por cliente/ciclo, obligación dentro de un listado e imputación por pago/obligación/concepto. `payment(store_id,idempotency_key)` identifica reintentos del mismo registro.

La idempotencia del corte se resuelve mediante `payment_statement(store_id,customer_id,cycle_month)` y generación transaccional. Los atrasos se referencian desde su obligación original; sumar snapshots históricos no es calcular deuda. Los intereses adicionales a la fecha de consulta/pago se calculan aparte y no reescriben el listado original. El orden de compras se obtiene por `purchased_at` y código histórico, no por el orden del JSON.

Todas las relaciones conservan historia con ON DELETE/UPDATE RESTRICT; las bajas de usuarios, tiendas, clientes y catálogo son lógicas. Esto también exige una política explícita para eliminar identidades de Auth con historia relacionada, en lugar de cascadas que borren operaciones.

## Reglas que requieren migraciones y servicios

El editor no representa por sí solo toda la seguridad ni las restricciones. Al implementar:

1. Crear enums o CHECK para estados, monedas, medios y modalidades. Validar límites/plazos/días, importes no negativos, cantidades positivas, inicial dentro del total y alguna modalidad habilitada por artículo. Capitalización solo para nominal, compatible con el periodo; tasas efectivas con capitalización NULL.
2. Añadir índice único parcial de condiciones vigentes por cliente (`valid_until IS NULL`), excluir intervalos de vigencia superpuestos y exigir `valid_until > valid_from`. Si un usuario solo puede tener una ficha por negocio, añadir unicidad parcial `(store_id,user_id)` para vínculos no NULL. Unicidad parcial de código de producto cuando se informe.
3. Verificar moneda idéntica entre versión de condiciones, venta, listado, obligación y pago. Bloquear cambios de moneda con obligaciones pendientes si no existe una política explícita de migración/conversión. No sumar monedas.
4. Bloquear cambios en términos/versiones ya referenciadas, importes contractuales y snapshots al corte. Cerrar vigencias y actualizar estados no autoriza reescribir contratos. No reabrir pagos ni admitir retroactividad contradictoria sin un flujo diseñado.
5. Verificar identidades, membresías, estado de tienda/cliente/artículo y autorización del responsable global en servidor. Las FK al revisor de una tienda o creador de un tope no prueban que sea administrador global.
6. Habilitar RLS en todas las tablas públicas. Comerciante: negocios con membresía autorizada; cliente: datos de fichas vinculadas; global: gestión de establecimientos y responsables, sin acceso financiero general por defecto. Las funciones privilegiadas comprobarán identidad y alcance; el rol no se toma del cliente.
7. Ventas: bloqueo del cupo del cliente, recálculo y registro atómico de contrato, líneas y cronograma. Cobros: bloqueo de obligaciones, total exigible sin pagos ordinarios parciales/excedentes, imputación global mora → compensatorios → capital y actualización atómica. No forzar cuotas futuras.
8. Proceso de corte programado, idempotente y con recuperación de pendientes; reconstruir el estado al instante histórico de corte aunque se ejecute tarde. No basta generar el listado al abrir una pantalla.
9. Igualdades monetarias: suma de líneas = total de venta; total menos inicial = principal; cuota = capital + interés; saldo final = inicial menos amortización; suma de amortizaciones = capital contractual; suma de imputaciones = pago. Validar la última cuota ajustada a centavos.
10. Implementar la validación con `rate_cap`: máximos no negativos, `valid_until > valid_from`, exclusión de intervalos superpuestos por moneda, comprobación de vigencia según `cap_validated_at`, comparación en TEA y protección de registros ya referenciados. Los índices únicos por `(id,currency)` y `(currency,valid_from)` están incluidos en el ERD; la exclusión temporal y las reglas restantes requieren migraciones/servicios. El mantenimiento se limita al administrador global y no usa cifras del informe como valores vigentes.

El SQL automático del editor no incorpora estas reglas, RLS ni funciones, y puede generar nombres de FK repetidos al existir varias relaciones entre el mismo par de tablas. Además, la referencia `auth.users` es gestionada por Supabase y debe apuntar a ese schema real, no a una tabla pública cuyo nombre contenga un punto. Por eso la exportación requiere adaptar orden de índices/FK, nombres, schemas y permisos antes de convertirse en migraciones.

Fuentes: REQUISITOS, ARQUITECTURA, REGLAS_FINANCIERAS, enunciado, informe y retroalimentación local. El diseño corrige los problemas señalados por el profesor: administrador global independiente, precios numéricos separados, escalas decimales y dos tasas diferenciadas por cliente. La migración de identidad/negocios se aplicó únicamente a PostgreSQL temporal de pruebas; no existe aún conexión a Supabase remoto.

## Implementación incremental de identidad y negocios

El diseño incorpora `store.registration_key` (UUID único para reintentos), `activated_at` y `deactivated_at`, documentados antes de crear la migración. El artefacto actual tiene 220 columnas y 24 índices; la validación del editor descrita al inicio corresponde a la revisión original de 217 columnas. Las referencias JSON de los campos/índices añadidos se verificaron, sin repetir en esta etapa la apertura en la extensión.

`202611290001_identity_stores.sql` implementa únicamente `user`, `store`, `store_memberships` y `customer`, RLS y RPC de esta etapa. Usa texto con CHECK donde corresponde a estados y límites del diseño. No crea tablas financieras, defaults ni rate_cap. La confirmación de correo pertenece a Auth; una cuenta confirmada puede entrar a `/acceso` aun sin contextos operativos y esperar habilitación global.
