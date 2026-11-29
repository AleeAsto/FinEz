# Arquitectura pendiente de implementación

La primera etapa solo implementa la presentación y la navegación. Estas notas describen las capas futuras; sus carpetas se crearán cuando contengan código real.

## Selector de negocio y contexto de acceso

Idea acordada el 29/11/2026: reutilizar el selector de negocio para elegir también el rol con el que la cuenta accede a cada establecimiento. Una misma identidad puede administrar algunos negocios y ser cliente de otros.

Ejemplos de opciones:

- Bodega Don José · Administrador
- Panadería Lucía · Cliente
- Bazar Central · Administrador

Al desplegar el selector, mostrar los negocios asociados al usuario junto con su rol. Al seleccionar una opción, actualizar el contexto activo y navegar al espacio correspondiente: gestión del negocio para el administrador o portal del cliente para el cliente, con su menú y permisos. Si una persona tiene ambos roles en el mismo establecimiento, mostrar cada contexto como una opción diferenciada.

El backend devolverá los contextos autorizados de la identidad autenticada a partir de membresías y asociaciones verificadas a clientes. Compartir un correo no basta para vincular cuentas ni conceder acceso. Cada operación y consulta deberá validar en servidor el usuario, el negocio y el rol seleccionados.

El diseño `FinEz.erd` ya contempla `store_memberships` y `customers.user_id` para estas relaciones. Al implementar, separar identidad, lista de contextos permitidos y contexto activo en el modelo de sesión; el cambio de selector no debe crear cuentas adicionales ni mezclar datos entre negocios. El contexto de administración global seguirá siendo independiente de una tienda.

Estado: idea documentada; selector de contextos todavía pendiente de implementación.

Los layouts de administración global y portal incorporarán las comprobaciones `GLOBAL_ADMIN` y `CUSTOMER` en el servidor cuando se implemente autenticación. Por ahora no aplican permisos ni representan sesiones reales.

## Módulos funcionales

Cada módulo reúne su presentación específica y, cuando se implementen, sus casos de uso (`application/`) y reglas (`domain/`). No crear servicios, interfaces ni repositorios vacíos.

| Módulo | Responsabilidad futura | Dependencias permitidas |
| --- | --- | --- |
| `auth` | Identidad y contextos autorizados | Persistencia de identidad |
| `businesses` | Negocios, responsables y defaults | Auth y persistencia |
| `customers` | Clientes y condiciones pactadas | Businesses y persistencia |
| `products` | Catálogo y modalidades | Businesses y persistencia |
| `sales` | Ventas y cronogramas | Customers, products, finance y persistencia |
| `payments` | Registro e imputación de cobros | Customers, billing, finance y persistencia |
| `billing` | Listados históricos al corte | Sales, finance y persistencia |
| `finance` | Cálculo puro y centralizado | Decimal.js, sin React ni DB |

Esta etapa solo contiene la presentación del contexto del negocio y la navegación. Las páginas permanecen en `app/`; los componentes comunes en `components/`. Las carpetas adicionales se crean al incorporar código real. No hay módulo de Reportes.

## Capa de aplicación y dominio

Ubicación reservada para los casos de uso del negocio, validaciones y coordinación con persistencia. No contiene implementación en esta etapa visual. La identidad de `modules/businesses/presentation/preview-context.ts` es exclusivamente temporal y no concede acceso.

Al añadir servicios, mantener las reglas sin dependencias de React. Los adaptadores de Next.js (Server Actions o Route Handlers) delegarán en esta capa; el servidor verificará identidad y relaciones autorizadas. Los defaults de negocio no modificarán condiciones de clientes ni contratos existentes.

## Motor financiero pendiente

Sin implementación ni fórmulas ejecutables en esta etapa. Futuro módulo puro de tasas, días comerciales, ciclos, pago único, gracia total, método francés, mora, límite, imputación y redondeo. No depende de React, Next.js ni persistencia.

Reglas de referencia: `docs/REGLAS_FINANCIERAS.md`; escenarios y pruebas futuras en `tests/finance/`. Usará Decimal.js y trasladará decimales como strings entre capas. Los resultados ilustrados en Figma o el informe no son fixtures verificados.

## Capa de persistencia pendiente

Ubicación para consultas y adaptadores de persistencia exclusivos del servidor. No hay cliente Supabase, conexión, migraciones, seeds ni acceso a variables de entorno en esta etapa. La configuración existente y las dependencias instaladas se conservan.

Cuando se implemente, el acceso partirá de casos de uso autorizados, con RLS y transacciones para ventas y cobros; no se importará persistencia desde componentes cliente. Las migraciones vivirán en `supabase/migrations/` al existir un esquema real. El administrador global no pertenecerá obligatoriamente a una tienda.


