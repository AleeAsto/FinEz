# FinEz — Estado y pendientes reales

Revisión: 29/11/2026. Se contrastaron las rutas, servicios, migraciones, fórmulas y pruebas del repositorio con REQUISITOS.md y REGLAS_FINANCIERAS.md. Esta revisión no implementa los módulos pendientes ni modifica la configuración remota de Supabase.

## Estado actual

- Auth usa Supabase y cookies SSR; no hay cuentas ni sesiones locales predeterminadas.
- Administración global tiene rutas para listar, registrar, editar y activar/desactivar negocios; autorización de servidor y RLS/RPC. Falta cerrar un problema de finalización del alta descrito abajo.
- El selector obtiene contextos de membresías y asociaciones verificadas. La consulta histórica de un cliente puede conservarse si una tienda se desactiva. El rol global es independiente de una tienda.
- Las ocho vistas del administrador de negocio se conservan y cargan listas vacías de forma explícita después de verificar el contexto. Los formularios se pueden abrir y explorar. El guardado permanece deshabilitado porque no hay persistencia real de esos módulos; no hay fallback a demo ni escritura en localStorage.
- La migración actual crea cuatro tablas propias: user, store, store_memberships y customer. Auth gestiona auth.users. La existencia de customer prepara relaciones y acceso; no significa que exista su CRUD.
- El portal del cliente sigue siendo una página de contenido pendiente.
- Se retiraron la opción «¿Olvidaste tu contraseña?», su modal, la solicitud de recuperación por correo y la pantalla/API asociada de actualización de clave. No se implementará recuperación por correo en este alcance. Los cambios internos de credenciales corresponden a Supabase Auth administrativo.

## Prioridades

| Prioridad | Pendiente | Qué falta exactamente |
| --- | --- | --- |
| P0 | Finalizar de forma consistente el alta global de negocio | Durante la creación de una cuenta de prueba mediante Admin API se observaron tienda y membresía pendientes, aunque se esperaba alta activa. Se habilitó ese negocio mediante RPC global. La ruta POST /api/businesses debe comprobar el resultado, completar la habilitación y resolver reintentos que encuentren la identidad/tienda ya creada. No basta devolver 201 tras createUser. Revisar que la clave de solicitud no se asocie por error a otra alta. |
| P0 | Definir registro sin envío de correos | Retirar recuperación no altera la confirmación del registro. signUp y /auth/confirm siguen contemplándola. Si el equipo excluye todo correo, configurar una política coherente en Supabase y conservar siempre la solicitud pendiente hasta aprobación global. El alta global existente confirma internamente la identidad. No se cambió esa configuración remota en esta revisión. |
| P0 | Clientes y condiciones históricas | CRUD real por negocio, documentos únicos por tienda, baja lógica, moneda PEN/USD, límite, cuotas, corte/hora/pago y versiones de tasas nominales/efectivas. Reemplazar listas vacías y habilitar guardado únicamente al existir servicio/DB. |
| P0 | Catálogo | Migración y CRUD de product_service: productos/servicios, código, unidad, marca, proveedor, descripción, imagen, precios contado/lista, modalidades y baja lógica. Mantener snapshots al vender. |
| P0 | Motor financiero de servidor | Centralizar las funciones puras existentes y ampliar contratos/validación. El servidor debe leer condiciones autorizadas, verificar tasas/topes/cupo y recalcular antes de guardar. No aceptar importes calculados por el navegador como autoridad. |
| P0 | Topes rate_cap | El diseño está documentado, pero no hay tabla/migración/validación ejecutable en esta etapa. Añadir vigencias, moneda, comparación compensatoria/moratoria y referencia histórica sin interfaz nueva de gestión en esta fase. |
| P0 | Ventas y cronogramas | Persistencia atómica de credit_sale, credit_sale_item y payment_schedule; modalidades, gracia, cuota francesa, snapshots, cupo bajo bloqueo y prevención de concurrencia/reintentos. |
| P0 | Listados al corte | payment_statement y statement_item inmutables, generación automática programada, catch-up idempotente, reconstrucción al instante de corte y separación de atrasos sin duplicar deuda. La pestaña actual no implementa estos snapshots. |
| P0 | Cobros | payment y payment_allocations, total exigible correcto por cliente/ciclo, rechazo de parciales/excedentes, mora separada, prelación global mora → compensatorios → capital, liberación de cupo y prevención de doble cobro/retroactividad. |
| P0 | Portal del cliente | Consultas reales de su propia ficha, operaciones, cronogramas, listados y pagos. Vincular identidades con prueba de control; nunca por coincidencia de correo. No hay flujo de invitación/vinculación implementado. |
| P0 | Seguridad financiera y pruebas integradas | RLS de las tablas futuras, FK compuestas por tienda/cliente/moneda, datos cruzados rechazados, condiciones inmutables, concurrencia, reintentos y dos escenarios completos con resultados independientes. Las políticas actuales solo cubren el subconjunto migrado. |
| P1 | Configuración y defaults | Persistir store_defaults y completar Mi cuenta/condiciones del negocio. Hoy Configuración ofrece selector y solicitud de otro negocio; no guarda defaults financieros ni edición de perfil. |
| P1 | Dashboard real | Obtener indicadores desde obligaciones y pagos persistidos, sin sumar monedas diferentes. El dashboard actual es presentación vacía; no es un reporte de deuda real. |
| Entrega | Documentación y ayuda | Revisar ayudas por campo de las vistas del compañero (hay selectores/casillas sin tooltip), reconciliar informe/ERD con las migraciones, completar evidencias y porcentaje/integrante de apoyo IA. |

## Dónde están las fórmulas

Archivo implementado: modules/merchant/domain/finance.ts. Es TypeScript puro con Decimal.js, reutilizable desde servidor, pero actualmente lo importan componentes cliente de presentación. No hay ningún cálculo financiero invocado desde app/api ni desde las RPC de las migraciones actuales.

| Función | Línea actual | Responsabilidad |
| --- | --- | --- |
| decimal / money | 5–7 | Precisión de 40 dígitos y redondeo HALF_UP a centavos |
| commercialDays | 21 | Días comerciales 30E/360 |
| cycle | 26 | Fecha de corte y pago base según fecha de compra |
| simulateSale | 33 | Precio de lista menos inicial, interés por días, gracia capitalizada, conversión mensual efectiva y cronograma francés |
| capitalPending / availableCredit | 64–65 | Capital comprometido y cupo disponible en el workspace |
| settle | 67 | Compensatorio adicional y moratorio por atraso, separados |
| paymentGroup | 75 | Agrupación actual de obligaciones hasta el vencimiento seleccionado |

Las pruebas de estas fórmulas están en tests/merchant-finance.test.ts. Las convenciones y decisiones provisionales están en REGLAS_FINANCIERAS.md: base 30E/360, precio lista como política provisional, gracia, redondeo, mora, prelación y escenarios académicos.

### Diferencias con un motor backend terminado

- Solo se modelan tasas efectivas anuales como porcentajes en Customer. Faltan contratos nominales, periodos/capitalización, tasas como fracciones con escalas acordadas y validación de topes.
- La simulación trabaja con fechas y corte al final del día; falta el instante/hora pactado y la reconstrucción histórica.
- paymentGroup limita por vencimiento seleccionado; hay que validar el conjunto exigible completo a la fecha/ciclo y la prelación al persistir. No prueba por sí solo cumplimiento de todas las reglas de cobro.
- Hay una conversión TEM también escrita dentro de new-sale-page.tsx. Debe salir del componente y reutilizar la misma función central que el servidor.
- Las listas vacías de merchantService.load son un estado de presentación solicitado por el usuario, no una lectura financiera de Supabase. Todas sus escrituras siguen rechazándose explícitamente.

## Verificaciones y límites

La base de la revisión cuenta con pruebas unitarias de simulación/contratos, migración/RLS en PostgreSQL temporal y pruebas previas de login global en Supabase real. La prueba nueva de las ocho vistas con cuenta comerciante no pudo ejecutarse: la revisión automática de permisos falló por límite de uso, no por una decisión de inseguridad. No se intentó eludir esa revisión.

El resultado de build, TypeScript, ESLint y Vitest de la retirada de recuperación se registra en AI_USAGE.md. No se ejecutaron nuevos cambios de datos remotos ni pruebas de correo. Se mantienen fuera de alcance Reportes, audit_log, prepago, pasarela de pagos e interfaz nueva para gestionar topes.
