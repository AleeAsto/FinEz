# Diseño de base de datos de FinEz

Fecha: 29/11/2026. Archivo: [FinEz.erd](FinEz.erd). Es un diseño propuesto para PostgreSQL y Supabase, todavía sin migraciones ni conexión aplicada.

## Abrir el diagrama

En VS Code, abrir `docs/FinEz.erd` con **ERD Editor** de `dineug` (extensión instalada: `dineug.vuerd-vscode` 4.3.1). Si aparece el JSON, usar «Reopen Editor With…» y elegir ERD Editor. El archivo contiene el formato nativo 3.0.0, posiciones editables, tipos, claves primarias, nulabilidad, relaciones simples/compuestas e índices.

El documento se validó contra el [esquema oficial de ERD Editor](https://raw.githubusercontent.com/dineug/erd-editor/main/json-schema/schema.json). También se cargó con el propio motor de la extensión instalada: conservó las 15 entidades, 202 columnas, 25 relaciones y 21 índices al abrir y serializar, y permitió generar SQL. Esa exportación sirve para inspección; no es una migración ejecutable lista para Supabase.

## Entidades

| Entidad | Finalidad |
| --- | --- |
| `auth.users` | Referencia externa a identidades de Supabase Auth; no recrear esta tabla |
| `profiles` | Datos personales, estado y privilegio global interno, sin tienda obligatoria |
| `stores` | Establecimientos, responsables del alta/revisión y estado pendiente/activo/inactivo |
| `store_memberships` | Relación N:M entre negocios y administradores; rol/estado por negocio |
| `store_defaults` | Condiciones por defecto para nuevos clientes del establecimiento |
| `customers` | Fichas por negocio y vínculo opcional, verificado, a una identidad de portal |
| `credit_conditions` | Versiones históricas de moneda, límite, plazo, corte/pago y las dos tasas pactadas |
| `products_services` | Catálogo, dos precios numéricos, marca, unidad, proveedor, imagen y modalidades |
| `credit_sales` | Contratos de ventas, versión de condiciones, precios/base, gracia y resultados históricos |
| `credit_sale_items` | Líneas vendidas y datos/precios históricos del artículo |
| `payment_schedule` | Obligaciones de pago único o cuotas francesas; importes contractuales y vencimientos |
| `billing_statements` | Listados originales inmutables al corte, uno por cliente/mes de corte |
| `billing_statement_items` | Obligaciones referenciadas con sus importes al corte y tipo ciclo/atraso |
| `payments` | Registro manual del importe total recibido, fecha efectiva, medio y operador |
| `payment_allocations` | Distribución por obligación y concepto: mora, compensatorios y capital |

No se crean tablas de contraseñas, sesiones locales, Reportes, inventario, impuestos, pagos online o exportaciones. Las invitaciones y recuperación se delegarán a Supabase Auth y a flujos verificados; conocer el correo no autoriza vincular una ficha de cliente.

## Identidad y roles

Una identidad de Supabase puede tener varias membresías y varias asociaciones verificadas a fichas de cliente. La sesión podrá elegir un contexto autorizado sin duplicar cuentas ni conceder permisos por un valor recibido del navegador.

- Administrador global: `profiles.is_global_admin`, asignado solo por operaciones internas; no tiene `store_id` obligatorio. Equivale a SYSTEM_ADMIN en el prototipo.
- Administrador del negocio: membresía STORE_ADMIN activa, equivalente a MERCHANT en requisitos. Puede gestionar varios negocios autorizados.
- Cliente: `customers.user_id` vinculado mediante verificación. Solo puede consultar sus propias fichas y operaciones; no registra pagos.
- Registro público: identidad/perfil más establecimiento y membresía pendientes. La activación global habilita la operación; no se autoriza al solicitante a modificar su estado o rol global.

RUC es único cuando está presente y puede quedar NULL, coherente con el formulario demo. No guardar cadenas vacías como ausencia. La identidad oficial de cliente es única dentro de tienda, no entre tiendas. El correo de login pertenece a Supabase; el correo de contacto de una ficha no implica acceso al portal.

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

Las FK compuestas incorporan tienda y, para obligaciones, cliente. Por ejemplo, `payment_allocations(payment_id,store_id,customer_id)` apunta a `payments(id,store_id,customer_id)` y `(schedule_id,store_id,customer_id)` a `payment_schedule(id,store_id,customer_id)`. Así no se puede imputar un pago a una obligación de otro cliente o negocio. Las ventas y líneas también vinculan cliente, condiciones y productos de su tienda.

Los índices únicos de alcance soportan esas FK. Otras unicidades impiden duplicar documento dentro del negocio, código de venta/cobro, línea de venta, cuota por venta, listado por cliente/ciclo, obligación dentro de un listado e imputación por pago/obligación/concepto. `payments(store_id,idempotency_key)` identifica reintentos del mismo registro.

La idempotencia del corte se resuelve mediante `billing_statements(store_id,customer_id,cycle_month)` y generación transaccional. Los atrasos se referencian desde su obligación original; sumar snapshots históricos no es calcular deuda. Los intereses adicionales a la fecha de consulta/pago se calculan aparte y no reescriben el listado original. El orden de compras se obtiene por `purchased_at` y código histórico, no por el orden del JSON.

Todas las relaciones conservan historia con ON DELETE/UPDATE RESTRICT; las bajas de usuarios, tiendas, clientes y catálogo son lógicas. Esto también exige una política explícita para eliminar identidades de Auth con historia relacionada, en lugar de cascadas que borren operaciones.

## Reglas que requieren migraciones y servicios

El editor no representa por sí solo toda la seguridad ni las restricciones. Al implementar:

1. Crear enums o CHECK para estados, monedas, medios y modalidades. Validar límites/plazos/días, importes no negativos, cantidades positivas, inicial dentro del total y alguna modalidad habilitada por artículo. Capitalización solo para nominal, compatible con el periodo; tasas efectivas con capitalización NULL.
2. Añadir índice único parcial de condiciones vigentes por cliente (`valid_until IS NULL`), excluir intervalos de vigencia superpuestos y exigir `valid_until > valid_from`. Si un usuario solo puede tener una ficha por negocio, añadir unicidad parcial `(store_id,user_id)` para vínculos no NULL. Unicidad parcial de código de producto cuando se informe.
3. Verificar moneda idéntica entre versión de condiciones, venta, listado, obligación y pago. Bloquear cambios de moneda con obligaciones pendientes si no existe una política explícita de migración/conversión. No sumar monedas.
4. Bloquear cambios en términos/versiones ya referenciadas, importes contractuales y snapshots al corte. Cerrar vigencias y actualizar estados no autoriza reescribir contratos. No reabrir pagos ni admitir retroactividad contradictoria sin un flujo diseñado.
5. Verificar identidades, membresías, estado de tienda/cliente/artículo y autorización del responsable global en servidor. La FK al perfil del revisor no prueba que sea administrador global.
6. Habilitar RLS en todas las tablas públicas. Comerciante: negocios con membresía autorizada; cliente: datos de fichas vinculadas; global: gestión de establecimientos y responsables, sin acceso financiero general por defecto. Las funciones privilegiadas comprobarán identidad y alcance; el rol no se toma del cliente.
7. Ventas: bloqueo del cupo del cliente, recálculo y registro atómico de contrato, líneas y cronograma. Cobros: bloqueo de obligaciones, total exigible sin pagos ordinarios parciales/excedentes, imputación global mora → compensatorios → capital y actualización atómica. No forzar cuotas futuras.
8. Proceso de corte programado, idempotente y con recuperación de pendientes; reconstruir el estado al instante histórico de corte aunque se ejecute tarde. No basta generar el listado al abrir una pantalla.
9. Igualdades monetarias: suma de líneas = total de venta; total menos inicial = principal; cuota = capital + interés; saldo final = inicial menos amortización; suma de amortizaciones = capital contractual; suma de imputaciones = pago. Validar la última cuota ajustada a centavos.
10. Si se implementan topes de tasas, guardar una política versionada por moneda/vigencia y comprobarla en servidor; no copiar los valores del informe como vigentes. Esa tabla adicional se definirá cuando se acuerde implementar ese alcance.

El SQL automático del editor no incorpora estas reglas, RLS ni funciones, y puede generar nombres de FK repetidos al existir varias relaciones entre el mismo par de tablas. Además, la referencia `auth.users` es gestionada por Supabase y debe apuntar a ese schema real, no a una tabla pública cuyo nombre contenga un punto. Por eso la exportación requiere adaptar orden de índices/FK, nombres, schemas y permisos antes de convertirse en migraciones.

Fuentes: REQUISITOS, ARQUITECTURA, REGLAS_FINANCIERAS, enunciado, informe y retroalimentación local. El diseño corrige los problemas señalados por el profesor: administrador global independiente, precios numéricos separados, escalas decimales y dos tasas diferenciadas por cliente. No se aplicó ningún cambio a una base de datos.
