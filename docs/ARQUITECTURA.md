# FinEz — Arquitectura de implementación

## Decisión
Monolito modular de tres capas en un repositorio. Prioridad: entrega académica funcional, no microservicios. Conservar Next.js existente (App Router), React, TypeScript, Tailwind; Supabase PostgreSQL/Auth, Decimal.js, Zod, Lucide React y Vitest. Vercel como opción de despliegue; no requisito del enunciado. No instalar Recharts salvo necesidad real. Node 24; @types/node@24 resuelve el conflicto observado con Vitest. Respetar lockfile existente.

## Capas
1. Presentación: layouts por rol, páginas y componentes reutilizables. Formularios y simulación, sin autoridad sobre montos ni permisos.
2. Aplicación/dominio: Route Handlers o Server Actions como adaptadores delgados, validación Zod, servicios por módulo, motor financiero puro. Servidor autorizado recalcula y persiste; no duplicar fórmulas.
3. Persistencia: Supabase PostgreSQL, Auth, RLS, migraciones, consultas encapsuladas y funciones SQL transaccionales donde sea necesario. Storage para imágenes si se usa carga real.

## Estructura propuesta (adaptar al repo)
```text
AGENTS.md
docs/                    # requisitos, reglas, arquitectura, Figma y uso IA
src/
  app/
    (auth)/              # /login, /registro
    (merchant)/negocio/  # /negocio/inicio, clientes, ventas, cobros, productos, configuracion
    (customer)/portal/   # /portal, /portal/compras/[id]
    (admin)/admin/       # /admin/negocios
    api/                 # si se usan Route Handlers
  components/
    ui/ layouts/ forms/ tables/
  modules/
    auth/ businesses/ customers/ products/
    sales/ payments/ billing/ finance/
  lib/                   # clientes Supabase browser/server, validación, utilidades
  types/
supabase/
  migrations/
  seed.sql
tests/
public/
.env.example
README.md
```
Los nombres son orientativos. Route groups no generan prefijos de URL; usar segmentos reales para evitar colisiones entre roles. Mantener código exclusivo del servidor fuera del bundle cliente; usar `server-only` cuando proceda.

## Motor financiero
Módulo `finance` independiente de React y DB: `rates`, `day-count`, `billing-cycle`, `single-payment`, `grace-period`, `french-method`, `late-interest`, `credit-limit`, `payment-allocation`, `rounding`, `types`. API pura y tipada con Decimal; test unitario por módulo y escenarios integrados. Un solo criterio para precios, días, tasas y redondeo. Servicios de ventas/cobros emplean resultados validados; DTOs decimales como string.

## Modelo relacional propuesto
Adaptación del modelo original de ocho tablas para cuentas multitienda y cortes. Confirmar ERD final con migraciones.

| Tabla | Datos/relaciones principales |
|---|---|
| auth.users (gestionada) | Identidad y credenciales Supabase Auth |
| profiles | user_id FK Auth, nombres, contacto, estado, rol global controlado servidor |
| stores | id, datos de establecimiento, giro, estado, moneda default, alta/baja |
| store_memberships | store_id, user_id, rol comerciante, estado; unique(store_id,user_id) |
| store_defaults | store_id, defaults de tasas, moneda, límite, plazo, corte/pago; no afectan contratos existentes |
| customers | id, store_id, datos, user_id nullable para portal, estado; DNI único dentro de tienda cuando aplica |
| credit_conditions | customer_id, moneda, límite, plazo, corte/pago, tasas y capitalización vigentes; versionar o snapshot |
| products_services | id, store_id, nombre, tipo, unidad, marca, proveedor, imagen, precios y modalidades, estado |
| credit_sales | id, store_id, customer_id, fechas, modalidad, moneda, principal, inicial, gracia, tasas/condiciones snapshot, estado |
| credit_sale_items | sale_id, producto_id, cantidad, precios y descripción histórica |
| payment_schedule | sale_id, número, vencimiento, saldo inicial, interés, amortización, cuota, saldo final, estado |
| billing_statements | store_id, customer_id, ciclo, corte, vencimiento, moneda, totales snapshot, unique por cliente/ciclo |
| billing_statement_items | statement_id, schedule_id, capital/interés/tasas snapshot; referencias a obligaciones; no duplicar deuda |
| payments | id, store_id, customer_id, fecha efectiva, monto, moneda, medio, referencia, operador, idempotency_key |
| payment_allocations | payment_id, schedule_id, concepto, importe, días de mora y tasa aplicada cuando corresponda |

Un cliente tiene muchas ventas; venta muchas líneas y obligaciones; pago muchas imputaciones; corte muchas obligaciones. Un usuario puede tener múltiples membresías y asociaciones verificadas a clientes. Los roles efectivos se obtienen de relaciones autorizadas, no de inputs del cliente. Evitar tablas duplicadas para saldos si se pueden derivar de cronogramas e imputaciones; si hay saldos materializados, mantenerlos atómicamente.

## Seguridad y consistencia
- RLS en todas las tablas expuestas. Comerciante solo stores autorizadas; cliente solo registros de su customer_id; global solo gestión de tiendas/responsables. No aceptar store_id arbitrario sin verificar relación. Validar también en backend y funciones SQL.
- FK/constraints coherentes entre tienda, cliente, venta, cuota y pago (FK compuestas o validación transaccional). Numeric exacto para dinero/tasas, unique por operación y cuotas. Estados válidos, no borrados físicos con historia.
- Venta: adquirir bloqueo de cliente/cupo, recalcular/validar y persistir venta + ítems + schedule de forma atómica. Pago: bloquear obligaciones, verificar montos/estado, insertar pago + asignaciones y actualizar estados atómicamente. No simular transacción con varias llamadas Supabase independientes. Usar RPC PostgreSQL transaccional con permisos restrictivos, o conexión DB server-side transaccional. Si cálculo Decimal ocurre antes del RPC, verificar versión/saldo bajo bloqueo y rechazar conflictos; no confiar en monto arbitrario del navegador.
- Corte: proceso idempotente por cliente/ciclo, con unique y transacción. Programador real (Supabase Cron u otro scheduler permitido) ejecuta periódicamente y recupera cortes pendientes. Generar snapshot conforme al instante de corte usando historial de operaciones; no incluir transacciones posteriores ni excluir pagos que ocurrieron después del corte. Probar ejecuciones tardías. Si scheduler no está disponible, documentar limitación y ejecutar catch-up al consultar, sin afirmar que eso cumple generación automática puntual.
- Sesiones Supabase SSR con cookies; verificación de identidad server-side; secretos solo servidor. Las claves publishable/anon se usan con RLS; service role/secret solo para operaciones internas necesarias, jamás frontend. No permitir que usuario edite su rol global. Invitación/vinculación de clientes segura.

## Configuración y operación
`.env.example` documenta variables sin valores reales, p. ej. NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (o ANON_KEY según configuración), SUPABASE_SERVICE_ROLE_KEY únicamente si se necesita para administración, y credencial DB solo si se adopta conexión directa. Elegir nombres consistentes en código. `.env.local` ignorado. Migraciones versionadas; seed con datos ficticios; credenciales demo mediante script seguro, no passwords reales en repo.

## Implementación y verificación
- Fase 1: esquema/RLS/Auth, cuenta global y dos tiendas demo; comprobar acceso.
- Fase 2: motor y pruebas; CRUD de clientes/catálogo y defaults.
- Fase 3: ventas y cortes; cobros y mora; pruebas de integración.
- Fase 4: conectar interfaces Figma y portal, administrador global, dashboard mínimo; accesibilidad y ayuda por campo.
- Fase 5: `npm run build`, `npx tsc --noEmit`, lint según package.json, `npx vitest run`, demo y README con pasos reproducibles. Si falta servicio externo, reportar qué pruebas no se ejecutaron. Actualizar ERD y documentación final a lo realmente implementado.

No crear módulo independiente de reportes ni exportaciones, no hacer cambios destructivos, no añadir infraestructura compleja. Mantener commits pequeños y coherentes. Separar datos de demostración de producción.
