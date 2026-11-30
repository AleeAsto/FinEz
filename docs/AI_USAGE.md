# Registro de apoyo de IA

## 29/11/2026 — Monto calculado sin campo de entrada

- Herramienta: Codex. Corrección solicitada: seguía apareciendo el cursor de escritura en el monto sombreado.
- Cambio: sustituir el input por un output semántico, con etiqueta y ayuda contextual, fondo gris y sin foco, selección ni cursor de escritura. El importe sigue derivándose de la liquidación y enviándose al confirmar. Prueba existente actualizada para comprobar que es un output.
- Aceptación, integrante responsable y porcentaje real: por completar por el equipo.

## 29/11/2026 — Apariencia deshabilitada del monto recibido

- Herramienta: Codex. Pedido: evitar la interacción con el importe automático y sombrearlo.
- Cambio: campo deshabilitado, con fondo gris, borde y texto atenuados, sin selección de texto ni foco. El cobro sigue enviando el monto de la liquidación. Comprobación del navegador actualizada para exigir el atributo deshabilitado.
- Aceptación, integrante responsable y porcentaje real: por completar por el equipo.

## 29/11/2026 — Monto recibido automático en cobros

- Herramienta: Codex. Pedido: impedir la edición del monto recibido y completarlo con el único importe aceptado.
- Cambio: campo de texto de solo lectura, sin controles numéricos; deriva de la liquidación vigente y se actualiza al cambiar la fecha efectiva. El envío utiliza directamente el total calculado, conservando la verificación del servidor.
- Verificación: TypeScript, ESLint de los archivos modificados y diff correctos. Flujo de cobro aislado en Edge a 1280/390: importe automático, campo no editable, envío del total y recibo correctos. El recorrido general se detuvo antes del cobro por un fixture antiguo sin RUC en Configuración; se ejecutó por separado el segmento de cobro con la misma API ficticia, sin escrituras remotas. Se actualizó la comprobación existente del monto y la búsqueda de estilos para admitir desarrollo.
- Aceptación, integrante responsable y porcentaje real: por completar por el equipo.

## 29/11/2026 — Reinicio de nueva venta tras completar una operación

- Herramienta: Codex. Pedido: corregir el bucle de «Venta registrada» al abandonar la confirmación y volver a crear una venta sin recargar.
- Causa: Cache Components conserva el estado mediante React Activity, incluido el resultado exitoso del formulario.
- Cambio: limpieza en `useLayoutEffect` al ocultarse el formulario después de un registro exitoso; reinicia confirmación, artículos, cliente, inicial, modalidad, fechas y estados auxiliares. Los borradores no enviados se conservan. Se aplica al formulario compartido de cuotas y pago único.
- Verificación: prueba de regresión `tests/sale-activity-browser.mjs` con el componente real dentro de React Activity y servicios aislados: dos ventas consecutivas, salida sin usar el enlace al historial, reinicio de campos y conservación de borradores, en ambas modalidades y anchos 1280/390. Edge requirió ejecución fuera del sandbox local; sin escrituras en Supabase. TypeScript, ESLint de los archivos modificados, 25 pruebas Vitest y `git diff --check` correctos.
- Fuente: guía local de Next.js sobre conservación de estado y limpieza de formularios tras envío exitoso. Aceptación, integrante responsable y porcentaje real: por completar por el equipo.

## 29/11/2026 — Comprobación de sesión durante prerenderizado

- Herramienta: Codex. Pedido: explicar ocho avisos repetidos de Next.js por `Date.now()` durante prerenderizado, señalando `ServerAccess`.
- Cambio: esperar `connection()` antes de comprobar el acceso en `ServerAccess`, compartido por negocio, administración global y portal. La autenticación se verifica por petición real dentro del `Suspense` existente; no se almacena en caché la sesión ni se desactiva Cache Components.
- Fuentes: documentación instalada de Next.js 16.4.6, flujo de sesión y uso de la hora actual en Supabase Auth. Confirmación visual de desaparición del aviso pendiente en la sesión del usuario.
- Aceptación, integrante responsable y porcentaje real de apoyo: por completar por el equipo.

## 29/11/2026 — Ayuda del administrador de negocio

- Herramienta: Codex. Pedido: revisar `/docs` y añadir una sección de ayuda encima de Configuración para el administrador de negocio.
- Aporte: ruta protegida por el layout existente, entrada «Ayuda», guía de uso con enlaces a los módulos, doce preguntas frecuentes desplegables con búsqueda y ejemplo de ayuda contextual. Estilos adaptables a móvil y escritorio, sin dependencias nuevas.
- Corrección solicitada: omitir el contacto de soporte técnico. No se inventaron correos ni números; ese medio del criterio d) queda excluido por petición expresa.
- Ajuste posterior solicitado: mover el acceso «Ayuda» del menú lateral a la barra superior, inmediatamente a la izquierda del usuario, conservando el contenido. En móvil se muestra el ícono con nombre accesible.
- Fuentes: requisitos, arquitectura, sistema de diseño, reglas financieras y componentes existentes; guías locales de Next.js.
- Verificación: TypeScript, ESLint, 25 pruebas Vitest y `git diff --check` correctos. `npm run build` interrumpido después de varios minutos sin progreso ni diagnóstico en la fase de compilación; build de producción y revisión visual en navegador pendientes de verificar.
- Aceptación del aporte, integrante responsable y porcentaje real: por completar por el equipo.

## 29/11/2026 — Cinco ventas vencidas por ficha sin operaciones

- Evidencia del usuario: Akane Tendo y Xian Pu tienen condiciones iniciales del 29/11, corte 10, pago 25 y ningún corte cerrado. Se entrega SQL exclusivamente en el chat para cinco ventas vencidas por cada una.
- Corrección: si además no existen ventas, pagos ni cronogramas y hay una única versión inicial, el trigger permite retirar/reinsertar esa condición todavía no referenciada. El SQL conserva todos sus campos salvo ampliar `valid_from` al periodo demo; usa `financial_command` para las diez ventas y crea cortes exclusivos de las dos fichas. Si existe historial previo, aborta toda la transacción; no desactiva protecciones ni cambia términos de contratos.
- Verificación en PostgreSQL 18 temporal con 001–010: cinco vencidas por cliente, dos cortes y diez líneas, liquidación, condiciones idénticas salvo vigencia inicial y reejecución sin duplicados. Sin escrituras remotas; consulta remota previa rechazada HTTP 403. Temporales retirados. Responsable y porcentaje real: por completar por el equipo.

## 29/11/2026 — Quince ventas para fichas existentes

- Pedido: agregar quince ventas entre Akane Tendo (00000003) y Xian Pu (00000004) de Helados Ale; entregar SQL en el chat.
- Aporte: lote transaccional con reparto aleatorio 8/7, productos existentes de fresa/mango, cantidades de 1–2 y fecha actual, mediante `financial_command`. Mantiene condiciones y límites; reejecución sin duplicados. Las ventas no se presentan como vencidas: se respeta el calendario vigente y la prohibición de alterar cortes cerrados.
- Verificación: PostgreSQL 18 temporal con migraciones 001–010; quince ventas, reparto 8/7, cronogramas futuros, condiciones intactas e idempotencia del lote. Archivos temporales retirados; sin ejecutar en Supabase. Responsable y porcentaje real: por completar por el equipo.

## 29/11/2026 — Datos ficticios de Helados Ale

- Pedido: script para dos clientes con ventas vencidas o próximas a vencer, usando Helado de fresa y Helado de mango existentes.
- Ajuste solicitado: nombres Eli Shane y Wario; entregar el SQL en el chat y retirar el archivo de `supabase/seeds`. No se ejecuta el script en remoto.
- Aporte: semilla SQL transaccional con búsqueda inequívoca de negocio/productos, fichas identificadas como demo y sin cuenta Auth, condiciones históricas iniciales solo para esas fichas, ventas calculadas por `private.create_sale`, cronogramas y cortes propios. No altera catálogo, condiciones de terceros, topes ni datos previos. Usa tasas, moneda y límite del negocio; sin topes vigentes aborta en vez de inventarlos.
- Verificación: PostgreSQL 18 efímero con migraciones 001–010; creación de dos ventas y cuatro líneas, cronogramas/cortes, reejecución, aislamiento de ficha previa, liquidación exigible/futura y cuatro fechas de cambio de mes. Sin conexión ni escrituras a Supabase. Integrante responsable y porcentaje real: por completar por el equipo.

## 29/11/2026 — Estilo compartido de selectores

- Pedido: mejorar el diseño de los selectores, especialmente el contexto activo de la barra lateral.
- Ajuste posterior solicitado: alinear el desplegable con el recuadro, igualar su tonalidad y excluir el negocio activo del listado. Se ancla el panel al contenedor y se oculta la opción activa conservando el valor visible; sin otros contextos el control queda deshabilitado. Verificado el cambio de alternativas con HTTP aislado en escritorio y móvil.
- Aporte: estilos compartidos de campos y opciones; bordes, foco, estados deshabilitados, flecha y panel con selección resaltada. El selector de negocio separa etiqueta/ayuda/icono y admite nombres extensos; se conserva la variante compacta del portal y el cambio autorizado existente.
- Se mantiene select nativo con teclado y lector de pantalla. La lista personalizada usa `appearance: base-select` cuando el navegador lo soporta; en otros permanece el desplegable del sistema con control visual mejorado. Sin nuevas dependencias ni cambios financieros.
- Verificación: build de producción, TypeScript, ESLint del componente y vista temporal con componentes reales/HTTP aislado en Edge, escritorio y móvil; apertura de opciones, cambio de contexto y ausencia de desbordamiento. Sin acceder a Supabase. Integrante y porcentaje real: por completar por el equipo.


## 29/11/2026 — RUC obligatorio por establecimiento
- Herramienta: Codex. Pedido: exigir el RUC de cada empresa según el informe.
- Cambios: validación compartida de 11 dígitos en formularios y API, campos obligatorios en altas y ediciones, migración de restricción de base de datos y actualización de pruebas. No se inventan RUC para negocios anteriores.
- Aplicación remota de `202611290010_required_store_ruc.sql` pendiente; los registros anteriores sin RUC requieren su dato real. Integrante responsable y porcentaje de apoyo: por completar por el equipo.

## 29/11/2026 — Integración de feat/business-admin-flow en develop

- Pedido: mergear la rama actual a develop y resolver conflictos si fuese necesario.
- Se actualizó develop local con origin/develop y se combinaron seis archivos en conflicto. Se conservaron selector compacto/portal, imágenes y vista previa del catálogo, ProductInput con código opcional y normalización de textos, junto con validaciones financieras, ayudas y cierre explícito de formularios. Se conservaron ambos registros de documentación.
- Integración local, sin push ni cambios de Supabase. Verificación del resultado mediante TypeScript, build, ESLint y Vitest; resultados comunicados al finalizar.
- Integrante responsable y porcentaje real: por completar por el equipo.


## 29/11/2026 — Campos completos del catálogo

- Herramienta: Codex. Pedido: incorporar los campos de productos ausentes en el formulario básico.
- Se agregan código opcional, marca, proveedor, descripción e imagen por URL HTTPS, con ayuda contextual y límites alineados con la API. Vista previa y miniatura en catálogo; icono de respaldo si no hay imagen o falla su carga. Se conserva el servicio existente y se envían campos vacíos explícitos para permitir quitarlos al editar. No requiere migración ni implementa subida de archivos.
- Verificación de Chrome con datos y respuestas ficticias en una ruta temporal retirada al finalizar: alta, edición tras recarga, limpieza de campos, rechazo de HTTP, recuperación tras imagen fallida y diálogo móvil sin desbordamiento. Sin escrituras remotas; persistencia real pendiente del recorrido autenticado del equipo.
- Integrante responsable y porcentaje real de apoyo: completar por el equipo.

## 29/11/2026 — Portal del cliente según Figma

- Herramienta: Codex. Pedido: ajustar la pantalla de consulta del cliente al diseño de Figma.
- Referencia de solo lectura: frame `43:7896`. Encabezado horizontal con selector de negocio, identidad y salida; bienvenida, metadatos del ciclo, tres tarjetas financieras, compromiso de pago y pestañas de obligaciones, compras y pagos. Iconos originales descargados en `public/figma/portal`, reutilizando `FigmaIcon` y el selector de contextos existente.
- Se conserva la carga autorizada por `protectPage` y la RPC `financial_workspace`. Presentación adaptable a móvil, detalle de compra con cronograma en diálogo nativo, navegación de pestañas por teclado y estados sin datos/condiciones. Los listados históricos siguen disponibles debajo del historial.
- Adaptaciones: sin exportación, conforme al alcance del MVP. Crédito disponible calculado con capital pendiente, según la regla existente; las cuotas pactadas se distinguen de los recargos por atraso. No se inventa una sincronización ni una fecha de corte cuando no existe snapshot; los recargos vencidos se determinan al cobro.
- Validación: TypeScript, ESLint, build y 20 pruebas Vitest correctos. Chrome sin interfaz, con ruta temporal y datos ficticios (retirada al finalizar): escritorio a 1280 px y móvil a 390/320 px; pestañas, teclado, detalle, Escape, pagos, vencidos, estados vacíos, carga de SVG y ausencia de desbordamiento horizontal de página. No se utilizaron cuentas reales ni se escribieron datos remotos. El recorrido autenticado real queda por comprobar con una cuenta de cliente.
- Integrante responsable y porcentaje real de apoyo: completar por el equipo.

## 29/11/2026 — Cierre explícito de formularios

- Pedido: evitar el cierre accidental de formularios y usar la X para cerrarlos.
- Cambio: el diálogo compartido ignora clics fuera, sobre su espacio vacío y Escape. Se retiraron botones Cancelar que cerraban formularios modales; se conservan guardados exitosos y acciones internas de retroceso/descarte. El menú móvil mantiene su comportamiento independiente.
- Se actualizó la comprobación de interfaz existente para conservar el borrador tras Escape/clic fuera y cerrar mediante X. Sin cambios de datos remotos.
- Integrante responsable y porcentaje real de apoyo: por completar por el equipo.


## 29/11/2026 — Diagnóstico de clave inválida al guardar cliente

- Pedido: investigar y resolver el error genérico de Supabase mostrado al guardar un cliente.
- Evidencia de solo lectura: Auth con clave pública HTTP 200; Auth y REST LIMIT 0 con clave privada HTTP 401, `Invalid API key`. No se consultaron filas personales ni se crearon cuentas, pagos o ventas. La configuración privada actual está rechazada; no se comprobó el esquema ni el alta autenticada.
- Aportes: mensaje específico para clave inválida en el adaptador HTTP y prueba de regresión. `.env.example` contenía credenciales y se sustituyó por placeholders; `.env.local` se conservó. Se actualizó PENDIENTES.md con el bloqueo confirmado y los pasos del responsable para corregirlo.
- Integrante responsable, aceptación y porcentaje real de apoyo: por completar por el equipo.


## 29/11/2026 — Implementación de los flujos aprobados del comerciante

- Herramienta: Codex. Pedido: aplicar todos los cambios de la propuesta de trece flujos, respetar la estructura y actualizar pendientes.
- Aportes: Configuración completa, editor común de condiciones/tasas y defaults reales en el alta por DNI; catálogo completo; cuenta corriente de cliente; contrato histórico, filtros/detalles al corte, liquidación consultada al servidor y recibos con imputaciones. Migración 009 para datos comerciales y perfil propios con autorización SQL y enriquecimiento histórico del workspace. Sin cambiar el motor financiero ni ampliar los módulos excluidos.
- Correcciones: conservar la clave de cobro hasta recuperar el recibo tras una respuesta ambigua; impedir elevación de rol, edición ajena y cambio de habilitación desde edición comercial; excluir membresías revocadas; evitar que defaults tardíos reemplacen condiciones de una ficha encontrada; permitir tres decimales en cantidades y separar pago único del selector de cuotas; IDs únicos en diálogos anidados y ayuda cerrada oculta pese a estilos de tablas. Retirado Exportar del historial por el alcance acordado.
- Verificación: build de producción, TypeScript, ESLint, 23 pruebas Vitest; PostgreSQL 18 temporal con nueve migraciones, escenarios A/B, RLS, edición propia y concurrencia. Edge headless escritorio/móvil con componentes reales y API aislada para los nuevos flujos; revisión de capturas. Build real sin sesión: ayudas y rechazo CSRF/anónimo de APIs nuevas. La prueba autenticada de lectura existente se actualizó, pero no se ejecutó contra cuentas remotas.
- Entorno: el sandbox bloqueó inicialmente PostgreSQL y Edge; se repitieron con permisos de ejecución. Un fallo de Turbopack al iniciar su proceso CSS se corrigió regenerando solo cachés de compilación comprobadas dentro del workspace; se conservó la configuración. No se alteraron variables privadas ni se añadieron dependencias.
- No se aplicaron migraciones ni se crearon/modificaron cuentas, contraseñas o movimientos en Supabase remoto. Pendiente aplicar 009 y verificar recorridos autenticados, topes y Cron reales. Sin commit ni push; se conservaron cambios previos en tmp/pdfs.
- Aceptación final, integrante responsable y porcentaje real: por completar por el equipo; no se inventan.

## 29/11/2026 — Propuesta de flujos del administrador de negocio

- Herramienta: Codex. Pedido: revisar el proyecto, los Markdown de docs, el informe actual y Figma mockup por mockup; proponer flujos con sus activadores antes de implementar y actualizar pendientes.
- Aportes: revisión estática de rutas, formularios, servicios y migraciones; contraste con enunciado e informe actual (5), de 55 páginas, disponible en Descargas; revisión individual de los 16 frames del comerciante en Chrome, con autorización del usuario y sin editar Figma. Se usaron las habilidades de gestión de plugins, PDF y uso del navegador; el plugin de Figma no está conectado.
- Resultado: propuesta por aprobar en PENDIENTES.md, diferenciando operaciones existentes de formularios, consultas y conexiones pendientes; actualización de evidencia de FIGMA_MAP.md. Se conservan restricciones de roles, historia, prepago diferido y módulos excluidos. Sin cambios de código, dependencias, datos/Auth remotos, commits ni push.
- Verificación: inspección estática y visual de Figma; lectura de restricciones y casos del informe. No se ejecutaron compilación ni pruebas ni se confirmó despliegue remoto durante esta fase documental.
- Aceptación, integrante responsable y porcentaje real: pendientes del usuario/equipo; no se estiman automáticamente.

## 29/11/2026 — Sincronización de metadatos de cuentas nuevas

- Pedido: resolver el error genérico al crear una cuenta de cliente tras corregir los permisos.
- Causa identificada en el código oficial de Supabase Auth (`internal/api/admin.go`): Auth Admin inserta el usuario antes de actualizar app_metadata. El trigger de INSERT no recibía todavía el DNI ni la clave de solicitud, aunque Auth creara la cuenta.
- Corrección: migración 008 con trigger de sincronización al actualizar metadatos administrativos, sin cambiar identidades establecidas ni contraseñas. Recuperación de perfiles incompletos únicamente si el DNI es inequívoco; no vincula fichas de negocio. Mensajes distintos para errores reales de Auth y altas exitosas con perfil incompleto.
- También se permite recuperar la misma contraseña inicial de un alta interrumpida sin ficha en el negocio cuando la cuenta sigue pendiente de cambio y el solicitante es el mismo comerciante que la creó. No se resetea ni se revela una contraseña personal o una provisional creada por otro comerciante.
- No se crearon cuentas de prueba ni se modificaron cuentas remotas. El equipo debe aplicar la migración y reintentar el alta. TypeScript y ESLint correctos; sin nuevas pruebas de navegador.

## 29/11/2026 — Permisos del alta de cliente y limpieza del formulario

- Pedido: retirar el texto redundante de comprobación de identidad y revisar el error de autorización al guardar un cliente.
- Diagnóstico remoto de solo lectura autorizado expresamente por el usuario: consulta LIMIT 0 con la clave de servidor al proyecto configurado. Supabase devolvió 403/42501 para `user`, con indicación de falta de SELECT para service_role. No se consultaron filas ni se modificaron cuentas o datos remotos.
- Corrección: migración 007 con SELECT únicamente de las columnas necesarias para aprovisionamiento y UPDATE únicamente de must_change_password/updated_at. No se desactiva RLS ni se conceden permisos al navegador. Retirado el párrafo redundante y su referencia aria-describedby; se conserva la casilla de confirmación.
- Pendiente aplicar la migración y repetir el alta manualmente. No se añadieron pruebas de navegador.

## 29/11/2026 — Alta de clientes por DNI y portal multinegocio

- Herramienta: Codex. Pedido: implementar la propuesta acordada de cuenta única por DNI y fichas por negocio; cuentas nuevas con contraseña provisional y cambio obligatorio. El usuario realizará las pruebas manuales; no se crearon ni ejecutaron pruebas de navegador o nuevas infraestructuras de prueba.
- Aportes: migración 006, búsqueda autorizada y registro transaccional de ficha/vínculo; alta Auth exclusivamente desde servidor; confirmación presencial de la tienda; protección de credenciales existentes y reintentos de la misma solicitud; pantalla de contraseña inicial con bloqueo en servidor/DB; selector lateral de negocios; eliminación de fichas sin movimientos conservando la cuenta.
- Correcciones: frontera Suspense para la nueva página de acceso, conservación de fichas antiguas sin vinculación masiva, rechazo de identidades ambiguas y validación de topes antes de crear cuentas. Se reutilizó el motor financiero y el selector existentes.
- No se desplegó la migración ni se escribieron cuentas o movimientos en Supabase. Se deja al equipo la prueba manual y la regularización de identidades antiguas ambiguas.
- Verificación ejecutada: build de producción, TypeScript (`tsc --noEmit`), ESLint y `git diff --check` correctos. La migración SQL no se ejecutó ni se probó contra Supabase en esta tarea.
- Integrante responsable, aceptación final y porcentaje real de apoyo: por completar por el equipo.

## 29/11/2026 — Corrección del cierre de sesión del superadministrador

- Herramienta: Codex. Pedido: investigar el bucle entre login y administración tras cerrar sesión del superadministrador.
- Hallazgo: el proveedor podía aplicar respuestas de restauración anteriores a un logout o cambio explícito de sesión. La navegación cliente con refresh conservaba el proveedor y podía reutilizar estado del panel.
- Corrección: las restauraciones se versionan y se descartan si quedaron obsoletas; el logout bloquea restauraciones, descarta estado y realiza navegación completa a login tras éxito del servidor. Los avisos entre pestañas usan el mismo canal para evitar reaccionar al aviso propio. Un fallo de logout mantiene la sesión y permite reintentar.
- Prueba de regresión: `tests/auth-session-browser.mjs` ejecuta los componentes reales con router y respuestas HTTP aislados. Cubre respuesta tardía tras un cambio explícito, logout del superadministrador con consulta pendiente, recarga y aviso entre pestañas. No escribe en Supabase ni prueba las credenciales reales del usuario.
- Integrante responsable, aceptación final y porcentaje real de apoyo: por completar por el equipo.

## 29/11/2026 — Gestión de topes desde la interfaz

- Herramienta: Codex. Pedido: implementar topes de tasas y dejar la revisión del formulario del cliente para después.
- Aportes: pantalla `/admin/topes`, navegación global, registro e historial por moneda/vigencia/fuente, cálculo del máximo moratorio como 15 % del compensatorio, conversión decimal de porcentajes a fracciones y consulta sin escritura en Configuración del negocio.
- Correcciones: validación de porcentajes vacíos y tasas inválidas sin excepciones decimales; fechas finales exclusivas; importaciones compatibles con Vitest. Se reutiliza la API y su autorización en PostgreSQL; no hay nuevas migraciones ni carga automática de topes.
- Verificación: 20 pruebas Vitest, compilación de producción, TypeScript y ESLint correctos. Edge headless con una API simulada, en escritorio y móvil: estado vacío, validación, conversión exacta, envío, historial y vista de solo lectura; capturas revisadas. Los valores del informe se usaron únicamente en pruebas aisladas; no se escribieron datos en Supabase ni se verificó el guardado autenticado remoto.
- Integrante responsable, aceptación final y porcentaje real de apoyo: por completar por el equipo.

## 29/11/2026 — Backend financiero según ERD e informe (4)

- Herramienta: Codex. Pedido: implementar el backend respetando la base propuesta, sus variables y las restricciones del informe; incorporar PENDIENTES.md y actualizarlo al terminar.
- Se leyó el informe adjunto (55 páginas), con extracción completa y revisión visual de la página 17; se contrastaron entradas de §§6.1, fórmulas de 6.3 y ambos juegos de 6.4 con el enunciado y el ERD. El informe nuevo fija precio contado, días 1–30 y plazo máximo 36; se corrigió la política provisional antigua basada en lista.
- Aportes: once tablas pendientes y cuatro migraciones adicionales, restricciones/RLS, funciones numéricas puras y transacciones para catálogo/clientes/defaults/ventas/cobros/cortes; endpoints validados y conexión del adaptador real; snapshots, portal de lectura y API de vinculación firmada; finalización consistente del alta global. Sin contraseñas propias ni nuevas variables públicas.
- Decisión técnica: recálculo autoritativo con PostgreSQL numeric dentro de la transacción, con potencias a 50 decimales de trabajo. Decimal.js sigue en validación y preview; el cliente no suministra totales contractuales autorizados. Se documentó en BACKEND_FINANCIERO.md.
- Correcciones durante la implementación: alias de import para Vitest; expectativas de escenarios actualizadas al contado; comprobación independiente de suma 500.76 del caso A; preservación de moneda por contrato e indicadores separados; se impide cambiar calendario con obligaciones/corte cerrado; se preserva desactivación global al reintentar altas.
- Verificación: PostgreSQL 18 temporal con todas las migraciones, CRUD, fixtures A/B, topes, RLS, history/catch-up, pagos y bloqueos; conexiones independientes para cupo y doble cobro. Build, TypeScript, ESLint y 17 pruebas Vitest correctos. Edge headless anónimo escritorio/móvil: login/ayudas y denegaciones de CSRF y operaciones financieras/vinculación sin sesión. No se prueba la UI financiera autenticada contra remoto.
- Comprobación remota exclusivamente de lectura: LIMIT 0 devolvió HTTP 401 para las tablas; no permitió comprobar el esquema. No se aplicaron migraciones ni se modificaron datos o Auth remotos. Permanecen pendientes claves válidas, despliegue, topes oficiales, Cron y pruebas autenticadas.
- Se actualizaron PENDIENTES.md, README, BASE_DATOS, REGLAS_FINANCIERAS y la guía de backend. Se conservaron los cambios previos del usuario en entorno y documentación; sin commits ni push. No se amplió al prepago ni a los módulos excluidos del MVP.
- Aceptación final, integrante responsable y porcentaje real de apoyo: por completar por el equipo.


## 29/11/2026 — Auditoría de pendientes, fórmulas y retiro de recuperación

- Pedido: revisar qué falta, localizar cálculos de backend y quitar «¿Olvidaste tu contraseña?» porque no se implementará recuperación por correo.
- Se retiraron enlace/modal, método del contrato/adaptador, acciones HTTP reset/password, pantalla/formulario de actualización y aceptación de tokens recovery/invite en el callback. Se conservó la confirmación de registro como flujo independiente; no se modificó configuración remota de Auth.
- Se reescribió PENDIENTES.md contra rutas, servicios, migraciones y pruebas actuales. Se identificó que finance.ts es un módulo puro usado por componentes cliente: no hay APIs financieras que lo invoquen. Se documentaron el mapa de funciones, reglas pendientes y finalización/idempotencia del alta global que dejó un negocio pendiente en la prueba previa.
- Verificación local: build, TypeScript, ESLint y 13 pruebas Vitest correctos. La inspección de fuentes no encuentra el flujo de recuperación retirado. Se actualizaron aserciones del test de navegador, pero no se ejecutó: la revisión automática de permisos falló por límite de uso. No se intentó eludirla ni se afirma una prueba de navegador nueva.
- Se mantienen las vistas del compañero con listas vacías y formularios explorables; su guardado permanece pendiente. Sin commits/push, creación de usuarios ni cambios de datos remotos en esta revisión.
- Integrante responsable, aceptación y porcentaje real de apoyo: por completar por el equipo.

## 29/11/2026 — Revisión del merge y retirada de demo local

- Pedido: revisar la integración pusheada; el usuario eligió retirar restos de demo local. Se actualizó develop mediante fast-forward al commit remoto `0b09e8c`, sin crear commits ni hacer push.
- Hallazgo: el layout integrado carecía de llave final y no compilaba. Se corrigió y se desacopló el proveedor financiero del shell/Configuración.
- Aportes: retirada de adaptadores, semillas, credenciales públicas y pruebas dependientes de almacenamiento local; conservación de componentes y cálculos puros del equipo; estado explícito de backend pendiente para los módulos financieros, sin simular datos o operaciones. Notas completas en REVISION_INTEGRACION.md.
- Verificación: build, TypeScript, lint, 11 pruebas Vitest y Edge headless escritorio/móvil. Con Supabase real se probaron login global, listado autorizado vacío, sesión al recargar, navegador independiente y logout. No se crearon ni modificaron cuentas o negocios.
- Correcciones del test: distinguir el anuncio accesible de ruta y verificar cookies mediante el navegador; reconocer configuración NEXT_PUBLIC incorporada al compilar. Sin reducir controles del producto.
- Aceptación, integrante responsable y porcentaje real: por completar por el equipo.

## 29/11/2026 — Restablecimiento autorizado del superadmin

- Tras confirmar `invalid_credentials` y recibir autorización explícita, se estableció la contraseña indicada por el usuario en la identidad existente mediante Supabase Auth Admin API. No se borró la cuenta ni se modificaron perfiles, negocios o membresías.
- Login por contraseña verificado correctamente con la clave pública del proyecto. Perfil ACTIVE y global; RPC de contextos devuelve SYSTEM_ADMIN. Se cerró únicamente la sesión de diagnóstico y se quitó el campo temporal de `.env.local`. Sin contraseñas/tokens en los resultados o documentación. La prueba fue por API; no se afirma una nueva prueba de navegador.

## 29/11/2026 — Diagnóstico del login remoto

- Se confirmó una identidad Auth con proveedor email, correo confirmado, sin bloqueo ni inicio de sesión exitoso previo. No se leyó ni cambió la contraseña. La lectura administrativa del perfil devolvió 403/42501 (`permission denied for table user`); eso no demuestra ausencia del perfil ni permite confirmar el permiso global.
- El login convertía todos los errores Auth en credenciales incorrectas. Se separaron credenciales inválidas, correo no confirmado, cuenta bloqueada, límite de intentos y fallo del servicio; el diagnóstico de servidor registra solo código/estado. Se añadió una prueba de regresión. Falta que el usuario vuelva a intentar el login para identificar el error real; no se afirma acceso exitoso.

## 29/11/2026 — Comprobación de conexión configurada por el usuario

- Se leyó `.env.local` sin exponer valores de claves. Auth remoto respondió HTTP 200 y la clave administrativa fue aceptada. Se comprobó que no existen usuarios Auth ni tablas FinEz expuestas (GET HTTP 404/PGRST205). Una consulta HEAD inicial no permitió determinar existencia; se corroboró mediante GET antes de informar el resultado.
- Pendiente: aplicar la migración versionada y crear el administrador global; no se crearon usuarios ni se modificó el esquema remoto durante esta comprobación.

## 29/11/2026 — Codex

- Ajuste del ERD solicitado por el usuario: agregar `rate_cap` por la observación del profesor sobre validación del tope, recuperar los nombres de las tablas del modelo previo donde corresponde y mantener `audit_log` fuera del alcance. Documentación y referencias actualizadas; sin ejecutar migraciones ni modificar el código de la aplicación.

- Pedido adicional: incorporar ayuda minimalista en los campos y luego mostrarla mediante iconos «i» con tooltip. Se añadieron asociaciones accesibles, soporte de hover/teclado/tacto y verificación en las pruebas existentes; revisión visual en escritorio y móvil. No se cambió la lógica del login ni del registro.

- Pedido: revisar el avance de login del compañero y crear el diseño de base de datos en formato `.erd` para ERD Editor de VS Code.
- Aportes: revisión del commit e3ae689, ejecución de build/lint/TypeScript y pruebas existentes de login/navegación; informe en REVISION_LOGIN.md y diseño propuesto FinEz.erd con notas en BASE_DATOS.md.
- Verificación del artefacto: esquema oficial de ERD Editor y apertura/serialización con el motor de la extensión instalada; claves, referencias y tipos revisados.
- No se modificó el código del login, no se conectó Supabase ni se aplicaron migraciones. Aceptación del equipo, integrante responsable y porcentaje real: pendientes de completar por el equipo.

## 28/11/2026 — Codex

- Pedido: primera etapa incremental de FinEz; estructura modular, exploración Figma, estilos compartidos, navegación y layouts por rol. Sin backend, cálculos, CRUD ni Reportes; sin commits ni push.
- Fuentes: documentos locales, enunciado, informe, retroalimentación del profesor, guías de Next.js instaladas y MCP de Figma en lectura.
- Aporte generado: componentes, rutas, tokens, estructura documentada, mapa de Figma, sistema de diseño y comprobación automatizada de navegación en navegador.
- Correcciones por instrucciones del usuario: elegir la variante con iconos y excluir la búsqueda del header; revisar el informe y la retroalimentación incorporados durante el trabajo.
- Organización solicitada: concentrar notas técnicas y pendientes en `docs/`, retirando los README internos y los comentarios añadidos al código de la primera etapa.
- Decisiones: layout persistente de negocio; referencias separadas de autenticación, administración global y portal; identidades temporales solo para representar negocio/usuario; funciones de negocio pendientes.
- Aceptación, correcciones adicionales y razones: pendientes de revisión del equipo.
- Integrante responsable y porcentaje real de apoyo: por completar por el equipo; no se estiman ni atribuyen automáticamente.

## 29/11/2026 — Codex: integración incremental Supabase

- Pedido: sustituir autenticación/persistencia locales en login, registro y administración; mantener interfaz y preparar múltiples contextos, servidor y RLS. El usuario confirmó que no existe proyecto Supabase y pidió instrucciones para crearlo sin otro repositorio.
- Aporte: migración de cuatro tablas propias, trigger de alta atómica, RPC y políticas RLS; rutas Next.js, cookies SSR, selector y solicitud de negocio adicional, recuperación y cambio de contraseña; .env.example y guía de configuración. Sin contraseñas propias, cuentas demo migradas, módulos financieros, Reportes ni audit_log.
- Correcciones: conservar adaptador demo como histórico fuera de composición; corregir ayuda faltante en diálogos administrativos; documentar ajustes ERD antes de escribir SQL; usar la clave secret solo en servidor. Corregidos selector de campo de la prueba de navegador y aviso de enlace inválido conforme a ESLint.
- Verificación: build, TypeScript, ESLint, cuatro pruebas Vitest, PostgreSQL 18 efímero para migración/RLS/transacciones y Edge headless escritorio/móvil sin backend configurado. No se verificaron Auth/correo Supabase remotos ni persistencia entre sesiones autenticadas reales.
- Herramientas: Codex, terminal local, documentación Next.js instalada, documentación oficial Supabase y Playwright del runtime. No se modificaron dependencias ni lockfile, ni se hicieron commits/push.
- Aceptación del equipo, integrante responsable y porcentaje real: pendientes de completar por el equipo.

## 29/11/2026 — Cambio de entorno solicitado

- Se comprobó la disponibilidad local: Docker ausente y WSL sin instalar. Se ejecutó Supabase CLI 3.4.0, sin login ni vínculo remoto; el arranque local falló por falta de Docker.
- El usuario canceló la preparación local y eligió Supabase en la nube. Se retiraron únicamente los scripts, configuración local y fixtures recién añadidos; se restauró la plantilla de entorno para nube y se conservaron la integración, migración y cambios previos. No se instaló Docker/WSL ni se creó un proyecto remoto.
