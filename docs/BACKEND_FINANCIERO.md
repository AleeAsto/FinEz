# Backend financiero de FinEz

Implementación: 29/11/2026. Fuentes: `docs/FinEz.erd`, el informe adjunto (4), §§6.1, 6.3 y 6.4, y el enunciado. Estado de despliegue y limitaciones: [PENDIENTES.md](PENDIENTES.md).

## Arquitectura

Next.js conserva las rutas HTTP y sesión SSR existentes. `/api/finance/[resource]` valida entradas con Zod y la identidad con Supabase Auth. Las RPC revalidan autorización dentro de PostgreSQL; nunca confían en el rol ni en totales enviados por el navegador.

Las operaciones financieras se concentran en funciones de dominio puras (`rate_tea`, `growth`, `day360`, `month_day`, `liquidation`) y servicios transaccionales en `private`. Se usa `numeric`, no float, con 50 decimales de trabajo para potencias. Las funciones mutadoras privadas no se conceden a `authenticated`; las operaciones públicas verifican tienda, membresía y estado. El adaptador de presentación usa Decimal.js y queda subordinado al cálculo de DB. Esta elección permite recalcular y bloquear cupo/cobros dentro de una única transacción, incluso al invocar directamente PostgREST.

Las tablas y columnas proceden del ERD. La clave de reintento de venta es `credit_sale.id`; su solicitud original se conserva en `calculation_snapshot`. El pago conserva `idempotency_key`. No se agregan tablas de sesiones, contraseñas ni tokens de vinculación.

## Migraciones

Aplicar en orden mediante CLI, después de configurar las credenciales de su propio proyecto:

```powershell
npx supabase login
npx supabase link --project-ref TU_PROJECT_REF
npx supabase migration list
npx supabase db push --remote --dry-run
npx supabase db push --remote
```

Conservar la configuración existente; no hacer `init` otra vez ni reset de una base compartida. La migración 001 es identidad. Las nuevas son 002 (once tablas financieras, restricciones y RLS), 003 (motor, RPC, snapshots y scheduler), 004 (vinculación verificada) y 005 (finalización de alta global).

La migración 003 registra el job por minuto si `pg_cron` ya está habilitado. En caso contrario, habilitar Cron desde Supabase y ejecutar `supabase/setup_statement_cron.sql`. Su función privada recorre tiendas y reconstruye cortes pendientes, aunque nadie abra las pantallas; vuelve a ejecutarse sin duplicar listados. El job se ejecuta con el propietario de DB, sin endpoint público ni secreto en el navegador. No basta con tener el archivo SQL: comprobar ejecuciones y errores en `cron.job_run_details`.

`node scripts/check-financial-backend.mjs` comprueba las tablas mediante LIMIT 0 sin devolver filas ni claves. En esta sesión devolvió HTTP 401 y no permitió verificar el esquema remoto.

## API HTTP

### Gestión de topes desde la web

El administrador global accede a **Topes de tasas** (`/admin/topes`) para consultar el historial y registrar una nueva vigencia por moneda. El formulario recibe el máximo compensatorio como porcentaje TEA y calcula automáticamente el máximo moratorio como el 15 % de ese máximo; el servicio convierte ambos a fracciones decimales antes de enviarlos a la API existente. Se requieren fechas de inicio y fin, referencia de la publicación y enlace HTTPS. La fecha final es exclusiva: para cubrir hasta el 30 de abril se registra el 1 de mayo como fin.

Los negocios consultan los mismos registros, sin controles de escritura, en **Configuración → Topes de tasas**. Se distingue entre vigencias próximas, vigentes y vencidas con fecha de Lima. La base rechaza intervalos superpuestos para una moneda y conserva el historial. No se implementa edición ni eliminación desde la interfaz.

Esta pantalla no necesita otra migración y no carga valores automáticamente. Los valores del informe son ejemplos académicos; el responsable debe registrar la publicación y el periodo que correspondan al uso del proyecto. Después de registrar un tope vigente para PEN, puede retomarse el alta de clientes con tasas dentro de los máximos. La revisión del resto del formulario del cliente queda pendiente.

Todas las rutas requieren sesión. POST exige Origin del mismo sitio. Las escrituras usan `{ "storeId": "UUID", "data": { ... } }`. En `rate_cap` se omite `storeId`. Cantidades, importes y tasas originales se envían como strings; tasas como fracciones, por ejemplo `"0.24"` para 24%. Los campos de periodo/plazo/días son enteros JSON. Las lecturas canónicas convierten números de DB a texto para evitar pérdida de precisión; el workspace devuelve contadores como enteros y montos/tasas como texto.

| Ruta | Función |
| --- | --- |
| GET `/api/finance/workspace?storeId=UUID` | Workspace de negocio con clientes, catálogo, ventas, obligaciones, pagos y snapshots. Solo comerciante autorizado. |
| GET misma ruta con `&customerId=UUID` | Lectura limitada a esa ficha; el cliente solo puede elegir una ficha vinculada a su identidad. |
| GET `/api/finance/quote?storeId=UUID&customerId=UUID&date=2026-08-30` | Liquidación por obligación y total exigible a la fecha. No incluye cuotas futuras. |
| GET `/api/finance/RECURSO?storeId=UUID` | Recursos canónicos: `credit_conditions`, `product_service`, `store_defaults`, `credit_sale`, `payment_schedule`, `payment_statement`, `statement_item`, `payment`, `payment_allocations`. Añadir `customerId` para lectura de cliente. |
| GET `/api/finance/rate_cap` | Topes registrados; requiere identidad activa. |
| POST `/api/finance/customer` | Alta/edición; `full_name`, `document_type: DNI`, `document_number`, teléfono/email y `conditions`. Con `id` edita; sin condiciones copia defaults. No recibe user_id. |
| POST `/api/finance/product` | Alta/edición del catálogo, nombres canónicos del ERD. |
| POST `/api/finance/customer_status`, `product_status` | `{ id, active }`, baja/reactivación lógica. |
| POST `/api/finance/defaults` | Guarda plantilla de condiciones; no cambia clientes ya registrados. |
| POST `/api/finance/sale` | Contrato, líneas y cronograma en una transacción. |
| POST `/api/finance/payment` | Liquidación y cobro total con imputaciones en una transacción. |
| POST `/api/finance/statements` | Catch-up autorizado adicional; no reemplaza Cron. `data: {}`. |
| POST `/api/finance/rate_cap` | Mantenimiento global de topes con fuente y vigencias. No hay valores ficticios de producción. |

El contrato completo validado está en `modules/merchant/application/financial-validation.ts`. Supabase también rechaza escrituras directas por RLS/permisos; las RPC vuelven a validar.

### Ejemplo de condiciones

```json
{
  "currency": "PEN", "credit_limit": "1500.00", "max_installments": 6,
  "cutoff_day": 20, "cutoff_time": "23:59", "payment_day": 26,
  "comp_rate_type": "EFFECTIVE", "comp_rate_value": "0.24", "comp_period_days": 360, "comp_capitalization_days": null,
  "mora_rate_type": "EFFECTIVE", "mora_rate_value": "0.12", "mora_period_days": 360, "mora_capitalization_days": null
}
```

Nominal: usar `NOMINAL` e indicar capitalización. Periodos permitidos por el informe: 1, 30, 60, 90, 180 y 360; capitalización compatible y no mayor al periodo nominal. Efectiva requiere capitalización nula. Los topes se cotejan en TEA.

### Venta

```json
{
  "id": "UUID_NUEVO_ESTABLE_PARA_REINTENTOS",
  "customer_id": "UUID_CLIENTE",
  "purchased_at": "2026-09-15T10:30:00-05:00",
  "payment_mode": "INSTALLMENTS", "down_payment": "0.00", "installments_count": 3,
  "items": [{ "product_id": "UUID_ARTICULO", "quantity": "1.000" }]
}
```

El servidor lee catálogo y condiciones; ignora cualquier total o tasa adicional no contratado en DB. `SINGLE` crea una obligación; `INSTALLMENTS` capitaliza la gracia y comienza el mes posterior al vencimiento base. `purchased_at` debe pertenecer a condiciones vigentes, no estar en el futuro ni alterar un corte/pago cerrado. Una entrada histórica se hace solo mientras su historia no contradiga registros ya cerrados.

### Cobro

```json
{
  "customer_id": "UUID_CLIENTE", "payment_date": "2026-08-30", "amount": "233.69",
  "method": "TRANSFER", "reference": "Referencia opcional", "idempotency_key": "UUID_ESTABLE_PARA_REINTENTOS"
}
```

Métodos del informe: CASH, CARD y TRANSFER. El código del recibo lo genera el servidor. El pago liquida todas las obligaciones exigibles a esa fecha. Se rechaza cualquier diferencia del total, incluso un céntimo. Mora y compensatorio extra se calculan sobre cada obligación vencida original. Los errores de dominio se devuelven como 422; conflictos de unicidad/vigencia, 409; falta de permisos, 403; falta de sesión, 401.

## Vinculación de portal

No se crean vínculos por correo ni se generan contraseñas temporales. Flujo para cuentas existentes:

1. Tras comprobar la identidad del cliente y su UUID de Auth por el procedimiento del equipo, el comerciante autenticado envía POST `/api/customer-access` con `{ storeId, customerId, userId, identityVerified: true }`.
2. Recibe un código firmado válido diez minutos y lo entrega al cliente por un canal verificado. No poner el token en URLs o logs.
3. El cliente, autenticado como ese `userId`, envía PUT a la misma ruta con `{ token }`.
4. La firma, identidad y vigencia se comprueban en servidor. La RPC reservada a service_role vuelve a comprobar que el emisor siga autorizado y que la ficha esté libre o vinculada a esa misma identidad. No reasigna fichas vinculadas a otro usuario.

Se usa exclusivamente en servidor la clave privada ya existente para la firma y la llamada administrativa. No se incorpora ninguna variable pública nueva. La UI de emisión/canje y el alta de cuentas de cliente no están resueltas por este endpoint; mantenerlas pendientes en el plan del equipo.

## Pruebas y dos juegos de datos

```powershell
npx vitest run
$env:TEST_PG_BIN = 'C:/Program Files/PostgreSQL/18/bin'
node tests/database.mjs
npm run build
npx tsc --noEmit
npm run lint
node tests/backend-browser.mjs
```

Las pruebas PostgreSQL crean un cluster temporal, simulan solamente la interfaz de Auth y aplican todas las migraciones en orden. No ejecutar `tests/database-bootstrap.sql` ni los fixtures contra Supabase. El runner elimina exclusivamente el directorio temporal que creó y detiene su servidor.

| Caso independiente del informe (4) | Resultado comprobado |
| --- | --- |
| A: contado 480, lista 500, TEA 24%, mora 12%, compra 15/09, corte 20, pago 26, tres cuotas | P=480.00; gracia 3.17; Pg=483.17; cuotas 166.92, 166.92, 166.92; total 500.76; capital pendiente tras primera cuota 324.99; disponible 1175.01 con límite 1500. |
| B: contado 230, lista 250, TNA 18% diaria, mora efectiva 15%, compra 02/08, vencimiento 25/08, pago 30/08 | Principal 230.00; ordinario 2.66; compensatorio de atraso 0.58; mora 0.45; pago 233.69; imputación compensatoria 3.24 y capital 230.00; disponible vuelve a 600. |

Los máximos del PDF se usan solo como fixtures académicos; no se presentan como topes vigentes. Pruebas adicionales: dos conexiones simultáneas, aislamiento de roles/tiendas, clientes de solo consulta, idempotencia, cambios históricos, precisión, cero intereses y centavos, instante exacto de corte y posterior, catch-up tras pagos y rechazo de parciales/doble pago.

La verificación autenticada sobre Supabase real no se ejecutó: la configuración actual fue rechazada con HTTP 401. Las pruebas de navegador anónimas y la compilación no prueban un despliegue remoto.
