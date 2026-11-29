# Arquitectura pendiente de implementación

Actualización 29/11/2026: integración Supabase de identidad y administración preparada en el mismo repositorio; migración/RLS probadas en PostgreSQL local. Falta crear el proyecto remoto y completar la verificación externa. Véase [SUPABASE.md](SUPABASE.md). Los módulos financieros siguen pendientes.

## Selector de negocio y contexto de acceso

Idea acordada el 29/11/2026: reutilizar el selector de negocio para elegir también el rol con el que la cuenta accede a cada establecimiento. Una misma identidad puede administrar algunos negocios y ser cliente de otros.

Ejemplos de opciones:

- Bodega Don José · Administrador
- Panadería Lucía · Cliente
- Bazar Central · Administrador

Al desplegar el selector, mostrar los negocios asociados al usuario junto con su rol. Al seleccionar una opción, actualizar el contexto activo y navegar al espacio correspondiente: gestión del negocio para el administrador o portal del cliente para el cliente, con su menú y permisos. Si una persona tiene ambos roles en el mismo establecimiento, mostrar cada contexto como una opción diferenciada.

El backend devolverá los contextos autorizados de la identidad autenticada a partir de membresías y asociaciones verificadas a clientes. Compartir un correo no basta para vincular cuentas ni conceder acceso. Cada operación y consulta deberá validar en servidor el usuario, el negocio y el rol seleccionados.

El diseño `FinEz.erd` ya contempla `store_memberships` y `customer.user_id` para estas relaciones. Al implementar, separar identidad, lista de contextos permitidos y contexto activo en el modelo de sesión; el cambio de selector no debe crear cuentas adicionales ni mezclar datos entre negocios. El contexto de administración global seguirá siendo independiente de una tienda.

Estado: selector y contexto activo implementados mediante relaciones verificadas, API de servidor y cookie HttpOnly. Pendiente de comprobar con Auth Supabase remoto y asociaciones reales de ensayo.

Los layouts protegidos verifican sesión/contexto en servidor. Las APIs y RPC aplican permisos independientemente de las guardas visuales. Auth remoto todavía requiere configuración.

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

Además de presentación/navegación, identidad y administración ya usan la integración preparada de Supabase. Las páginas permanecen en `app/`; los componentes comunes en `components/`. Las carpetas adicionales se crean al incorporar código real. No hay módulo de Reportes.

## Capa de aplicación y dominio

Ubicación reservada para los casos de uso del negocio, validaciones y coordinación con persistencia. Identidad/contextos y administración global ya tienen casos de uso y adaptadores HTTP/SQL; los módulos financieros siguen sin implementar. La identidad temporal de presentación y los adaptadores de demo se retiraron en la revisión de integración.

Al añadir servicios, mantener las reglas sin dependencias de React. Los adaptadores de Next.js (Server Actions o Route Handlers) delegarán en esta capa; el servidor verificará identidad y relaciones autorizadas. Los defaults de negocio no modificarán condiciones de clientes ni contratos existentes.

## Motor financiero pendiente

Existe la simulación pura de las vistas del comerciante en `modules/merchant/domain/finance.ts`, con sus pruebas. Sigue pendiente el motor y los servicios financieros de servidor con persistencia transaccional, topes y condiciones históricas. No depende de React, Next.js ni persistencia.

Reglas de referencia: `docs/REGLAS_FINANCIERAS.md`; escenarios y pruebas futuras en `tests/finance/`. Usará Decimal.js y trasladará decimales como strings entre capas. Los resultados ilustrados en Figma o el informe no son fixtures verificados.

## Capa de persistencia pendiente

Ubicación para consultas y adaptadores de persistencia exclusivos del servidor. Ya existen cliente Supabase de servidor, migración de identidad/negocios y variables documentadas. La conexión remota aún no está configurada; no se crearon seeds de cuentas ni tablas financieras. La configuración existente y las dependencias instaladas se conservan.

Cuando se implemente, el acceso partirá de casos de uso autorizados, con RLS y transacciones para ventas y cobros; no se importará persistencia desde componentes cliente. La migración de identidad/negocios ya vive en `supabase/migrations/`. El administrador global no pertenecerá obligatoriamente a una tienda.



## Revisión del merge y demo retirada

Se retiraron credenciales, identidades ficticias y adaptadores locales. La presentación del comerciante se conserva pero sus módulos de datos muestran indisponibilidad hasta conectar el backend. Configuración y navegación quedan accesibles. Se verificó el login global real y el listado vacío tras el merge; detalles en [REVISION_INTEGRACION.md](REVISION_INTEGRACION.md).
