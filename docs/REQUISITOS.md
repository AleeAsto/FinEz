# FinEz — Requisitos y alcance definitivo

Fuente: enunciado SI642 2026-20, pp. 2–3, 4–5, 7–8; informe de FinEz; decisiones finales de diseño. P0 = imprescindible para entrega; P1 = complemento sencillo; fuera de alcance = no implementar ahora.

## 1. Objetivo
Sustituir el cuaderno de fiado de pequeños negocios por una cuenta corriente permanente de créditos comerciales. Plataforma genérica para múltiples establecimientos de distintos giros, con datos aislados. La aplicación registra pagos recibidos por el comercio; no transfiere dinero.

## 2. Matriz obligatoria
| Enunciado | Implementación | Prioridad |
|---|---|---|
| Pág. 2, punto 1 | Login, roles, alta/baja de tiendas por administrador global, consulta autenticada del cliente | P0 |
| Punto 2 | Alta/baja de productos/servicios: proveedor si aplica, marca, descripción, unidad, imagen, precio contado/lista, modalidades | P0 |
| Punto 3 | Alta/baja de clientes y condiciones pactadas: tasas nominales/efectivas, moneda, límite, máximo de meses, corte y pago | P0 |
| Punto 4 | Método francés vencido simple ordinario, gracia total capitalizada, primera cuota al mes siguiente | P0 |
| Pág. 3, punto 5 | Pago único con interés por días, mora, compras después del corte al siguiente ciclo, validación límite, no pagos parciales a fecha de pago | P0 |
| Punto 6 | Generación automática de listado por cliente al corte, compras ordenadas por fecha, intereses acumulados y mora separada | P0 |
| Págs. 4–5, 6.b / 9 | Ayuda electrónica en cada campo de diálogo, login y persistencia de operaciones, conectividad, código, pruebas | P0 |
| Pág. 5, 6.d | Al menos dos juegos de datos de prueba | P0 |
| Pág. 8, Anexo A | Base 360/30, conversiones explícitas, mora → compensatorio → capital, importes 2 decimales y tasas ≥7 | P0 |

## 3. Roles y acceso
- GLOBAL_ADMIN: alta, edición, activación/desactivación de establecimientos y gestión de sus responsables. Cuenta creada internamente. No necesita consultar finanzas privadas de las tiendas.
- MERCHANT: registra clientes, catálogo, condiciones, ventas y cobros; consulta listados y estados de su negocio autorizado. Puede tener varios negocios y seleccionar uno. No puede asignarse rol global.
- CUSTOMER: solo lectura de su propia cuenta, compras, cronogramas, listados y pagos en los negocios a los que está asociado. Sin compra online ni registro de pagos.
- Login común por correo y contraseña; redirección según rol/relación autorizada. Si una cuenta tiene más de un contexto permitido, seleccionar contexto sin elevar permisos.
- Registro público de comerciante y primer negocio (decisión de diseño): crear cuenta y tienda pendiente de habilitación global, o usar alta por administrador global como camino principal del MVP. No permitir que el registro público eluda el alta/baja global. Mantener un estado explícito.
- Alta de clientes por DNI: la tienda busca la cuenta personal, confirma presencialmente identidad y datos, y crea su propia ficha con condiciones independientes. Cuenta existente: conservar credenciales. Cuenta nueva: crear en Supabase Auth con correo y contraseña provisional, que debe cambiar antes de consultar información financiera. DNI único por cuenta, múltiples fichas por negocio y selector en el portal. No vincular fichas antiguas sin cuenta automáticamente ni almacenar contraseñas en tablas propias. Una ficha sin movimientos puede eliminarse; con historial se desactiva. La cuenta personal se conserva.
- Baja lógica conserva historia; comercio inactivo no puede operar; como decisión conservadora, cliente puede consultar su historia si está autorizado. Documentar política y probarla.

## 4. Pantallas
### Inicio (P1)
Indicadores básicos calculados: deuda pendiente, cobros del día, importe vencido, clientes con deuda; accesos a nueva venta y cobro. No sumar monedas diferentes sin conversión; agrupar por moneda. Gráficos opcionales, no bloquear entrega.

### Clientes (P0)
Listado, búsqueda básica, alta/edición/baja y detalle. Datos: nombre, documento, contacto y estado. Condiciones: moneda, límite, máximo de cuotas, día/hora de corte, día de pago, tasa compensatoria y moratoria (nominal/efectiva, valor, periodo, capitalización para nominal), equivalencias y crédito disponible. Mostrar compras, obligaciones y pagos propios; habilitar acceso al portal. Defaults se copian al alta y son editables. No modificar contratos existentes al editar cliente.

### Productos y servicios (P0)
Listado y formulario de alta/edición/baja. Tipo, nombre, código opcional, categoría, unidad, marca, descripción, imagen (carga real o URL validada), proveedor si aplica, precio contado y precio lista/crédito, modalidades habilitadas (pago único y cuotas), estado. No inventario. Preservar datos y precios de cada artículo vendido aunque cambie el catálogo.

### Ventas a crédito (P0)
Pestañas Historial de ventas y Listados de pago al corte. Nueva venta: seleccionar cliente activo, artículos activos, cantidad, precio, inicial si corresponde, modalidad compatible con todos los artículos, cuotas permitidas. Mostrar condiciones pactadas, ciclo, gracia, capital y simulación. Para pago único mostrar vencimiento, principal, interés, total. Para cuotas mostrar cronograma (número, vencimiento, saldo inicial, interés, amortización, cuota, saldo final). Servidor recalcula, valida cupo y registra atómicamente. Historial con detalle y cronograma de cada venta.

### Ventas a crédito — Listados de pago al corte (P0)
Nuevo frame de Figma. Consultar por cliente, periodo, corte y estado. Mostrar fecha/hora de corte, fecha de pago, moneda y tasas aplicables por operación si difieren. Tabla de compras/cuotas ordenadas por fecha de compra (desempate por código), descripción, modalidad, número cuota, vencimiento, días de cálculo, capital, interés y total. Distinguir obligaciones del ciclo de atrasos anteriores; no duplicar arrastres. Resumen del importe pactado al corte y liquidación actualizada con compensatorio adicional, mora separada, total exigible y días por obligación si varían. Ver detalle y Registrar cobro (redirige a Cobros). Listado original histórico inmutable; liquidación a fecha de consulta/pago separada. Generación automática, idempotente, no solo botón manual.

### Cobros (P0)
Obligaciones pendientes y filtro vencidas; historial de pagos. Seleccionar cliente/ciclo/obligaciones exigibles y mostrar desglose. Registrar manualmente pago recibido: fecha efectiva, monto, medio (efectivo, billetera, transferencia u otro), referencia opcional. No ejecutar transacciones bancarias. Recalcular mora para cada vencimiento; rechazar pago ordinario parcial o excedente; registrar el total exigible seleccionado del ciclo, sin permitir eludir la regla pagando solo una cuota si existen varias exigibles en ese ciclo. Aplicar prelación, actualizar saldos, estado y cupo en transacción. Mostrar recibo interno de registro (no factura ni certificación). Historial con importes y distribución.

### Configuración (P1; parámetros y aislamiento P0)
Mis negocios: selector y listado, datos, registro de otro establecimiento sujeto a habilitación global. Condiciones crediticias y Tasas: defaults del negocio para nuevos clientes (no alteran existentes). Mi cuenta: datos básicos y cierre de sesión. No duplicar motor financiero ni aplicar defaults retroactivamente.

### Ayuda
Sección del administrador de negocio en `/negocio/ayuda`, accesible desde la barra superior a la izquierda del usuario. Incluye guía de uso, preguntas frecuentes con búsqueda y explicación interactiva de los íconos de ayuda contextual. Por indicación expresa del usuario (29/11/2026), se omite el contacto de soporte técnico; ese medio del criterio d) no se incorpora.

### Portal del cliente (P0)
Mi cuenta con selector de negocios asociados, deuda pendiente, disponible, fecha de corte y próximo pago. Pestañas obligaciones, compras y pagos; detalle del listado al corte y detalle de compra con artículos, tasas, cronograma y estado. Solo lectura; no canales de abono ficticios ni solicitudes de pago. Usar los mismos servicios que el comerciante con alcance de identidad restringido.

### Administración global (P0)
Listado de establecimientos, alta con responsable y datos, edición, activación/baja con confirmación. Filtros básicos por nombre/estado. Conservación de registros históricos. No dashboard financiero global.

### Autenticación (P0)
Login común; registro personal y primer negocio según política de habilitación; cierre de sesión; modal de acceso de cliente. Recuperación por correo fuera de alcance por decisión del equipo (29/11/2026). No recuperación por SMS ni MFA para MVP. Los formularios deben mostrar ayuda, validaciones y errores comprensibles.

## 5. Recortes definitivos
Excluir los cinco frames de Reportes de Figma: estados de cuenta (43:5901), cronogramas (43:6376), historial de pagos (43:6912), vencidas (43:8252), proyección (43:8682). Sus consultas necesarias se integran respectivamente en Clientes, Ventas y Cobros. El listado al corte vive en Ventas. Eliminar Reportes del menú. Omitir exportaciones, proyecciones, estadísticas y filtros complejos, landing, inventario, impuestos, facturación, pagos online, scoring, integración bancaria, notificaciones y animaciones complejas. Prepago no es exigido por el enunciado y se difiere para el MVP; el informe sí lo menciona, por lo que debe declararse la diferencia y no presentarse como implementado.

## 6. Criterios de aceptación P0
- Alta/baja de tienda, cliente y catálogo conservan historia y bloquean nuevas operaciones cuando corresponda.
- Dos tiendas con datos aislados; clientes solo ven sus propias operaciones; pruebas de acceso cruzado negativas.
- Venta antes/después del corte, pago único y cuotas con gracia; rechazo por límite, plazo o modalidad; cronograma correcto.
- Generación automática del listado exacto por corte, incluso si no se abre la interfaz ese día; ejecución repetida sin duplicados.
- Pago puntual y tardío, mora por vencimiento, rechazo parcial, prelación correcta, liberación de capital, no doble cobro.
- Datos reales persistidos en DB y ayuda por campo; 2 casos de prueba documentados y verificables.
- Actualizar informe, ERD y capturas a la implementación final; video ≤20 min y presentación académico/comercial. Declarar uso real de IA, incluyendo Codex, Stitch y ChatGPT, con porcentaje, integrante, pedidos, aceptaciones y correcciones (pág. 5, punto 10).
