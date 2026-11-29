# FinEz

Aplicación de gestión comercial de créditos para pequeños negocios, con Next.js 16, React 19 y TypeScript.

## Ejecutar

Requiere Node.js 24.

```powershell
npm ci
npm run dev
```

Abre http://localhost:3000. La ruta `/` redirige a `/login`.

## Autenticación implementada

- Login común por correo, DNI o RUC, con identificación automática del perfil.
- Registro en dos pasos: cuenta personal y datos del establecimiento. Conserva los datos al retroceder; las contraseñas solo permanecen en el estado del formulario hasta enviar o abandonar el registro.
- Validaciones, confirmación y visibilidad de contraseña, indicador de fortaleza, errores y estados de envío.
- Sesión local: 8 horas en sessionStorage; con «Mantener mi sesión», 7 días en localStorage. Cerrar sesión elimina ambas.
- Navegación por rol y guardas de presentación para las rutas existentes. Estos controles del navegador NO son autorización de servidor.
- Recuperación con formulario preparado, pero informa que no hay envío de correo implementado.

### Tres perfiles de demostración

Todos usan la contraseña pública `FinEz2026!`. También se pueden cargar desde el desplegable de la pantalla de login.

| Perfil | Correo | Identificador alternativo | Destino |
| --- | --- | --- | --- |
| SYSTEM_ADMIN | admin@finez.demo | — | /admin/negocios |
| STORE_ADMIN | comercio@finez.demo | RUC 20608945231 | /negocio/inicio |
| CUSTOMER | cliente@finez.demo | DNI 45892104 | /portal |

El portal del cliente conserva su placeholder; las ocho vistas del administrador de negocio ya están implementadas. Administración global sigue la referencia de Figma: barra lateral y cabecera propias, indicadores, filtros por giro y estado, tabla de comercios y paginación de cinco registros. Permite visualizar el resumen, editar los datos comerciales, activar solicitudes pendientes, desactivar/reactivar negocios y crear un negocio con su nueva cuenta de administrador. La desactivación pide confirmación, conserva los datos y bloquea el login y las sesiones abiertas del negocio; la reactivación permite volver a ingresar. Mi cuenta muestra el perfil de la sesión. El encabezado y comercio activo ahora toman sus datos de la sesión, y cerrar sesión funciona.

### Registro y relación con el informe

El informe (secciones 4.4 y 8) reserva al administrador global el alta y baja de tiendas. El Figma permite que un comerciante se registre públicamente. Se concilian mediante una solicitud `PENDING_APPROVAL`: el registro público siempre crea el perfil STORE_ADMIN y un establecimiento vinculado, pendiente de activación global. No permite elegir SYSTEM_ADMIN ni CUSTOMER. El login rechaza solicitudes pendientes. Para activar una solicitud en la demostración, inicia sesión con admin@finez.demo y FinEz2026!, busca el establecimiento en Negocios registrados y pulsa Activar negocio. Cierra esa sesión e ingresa con el correo y contraseña del comerciante. Usa la misma dirección (por ejemplo localhost:3000), navegador y perfil donde se registró la solicitud. La activación se persiste localmente y registra la fecha y el administrador que la realizó. El envío de correos sigue pendiente.

El modelo conserva `storeId: null` para SYSTEM_ADMIN, tienda obligatoria para STORE_ADMIN y CUSTOMER, y `customerId` para el cliente. Sigue el alcance del modelo del informe, sin implementar todavía pertenencias a múltiples establecimientos.

## Preparación para backend

```text
modules/auth/
  domain/auth.ts                      Tipos, roles, sesión y contrato AuthService
  application/auth-service.ts         Punto único de selección del adaptador
  application/validation.ts           Esquemas Zod compartidos por formularios y adaptador
  infrastructure/demo-auth-service.ts Adaptador local, cuentas ficticias y persistencia
  presentation/                       Formularios, componentes y contexto de sesión
app/auth.css                          Estilos adaptables de las vistas de autenticación
```

Para conectar una API real, implementa AuthService y reemplaza el adaptador en `application/auth-service.ts`. El contrato incluye login, register, restoreSession, logout y requestPasswordReset. Los formularios ya trabajan con objetos tipados de usuario, establecimiento, credenciales y sesión.

La administración tiene su contrato BusinessAdministrationService en modules/businesses/domain/administration.ts y su punto de composición en modules/businesses/application/administration-service.ts. El adaptador verifica la sesión SYSTEM_ADMIN antes de listar, crear, editar o cambiar el estado y no devuelve verificadores de credenciales en sus resultados. Los cambios del negocio de demostración se guardan por separado en finez.demo.primary-business.v1, sin alterar sus credenciales. Las ediciones y cambios de estado conservan sus fechas y responsables cuando corresponda.

El adaptador de demostración guarda solicitudes ficticias localmente bajo `finez.demo.registrations.v1`. Persiste un verificador PBKDF2 con sal aleatoria, nunca la contraseña en texto plano; omite confirmación de contraseña. La sesión usa `finez.demo.session.v1`. Estos datos pueden manipularse desde el navegador: NO usar con datos o contraseñas reales. Los datos de registro se conservan tras recargar; las contraseñas del formulario y los borradores no se persisten.

El backend deberá resolver las credenciales, asignar roles, validar el estado de usuario/tienda, verificar pertenencia en cada consulta, aplicar políticas de acceso, emitir y revocar sesiones seguras, gestionar recuperación y activar negocios. No se han agregado endpoints ficticios ni credenciales de Supabase. Sus dependencias existentes siguen sin conexión.

Las leyendas sobre cifrado bancario/SSL del diseño no se presentan como garantías implementadas. Los diálogos de condiciones explican el alcance local de la demostración; los términos y el aviso de privacidad definitivos siguen pendientes.

## Verificación

```powershell
npm run lint
npx tsc --noEmit
npm run build
```

Con el servidor abierto, las pruebas de navegador requieren Playwright disponible para Node y Microsoft Edge (o PLAYWRIGHT_CHANNEL con otro canal instalado):

```powershell
node tests/auth.mjs
node tests/navigation.mjs
node tests/admin.mjs
node tests/merchant.mjs
npx vitest run tests/merchant-finance.test.ts
```

BASE_URL permite cambiar el servidor (por defecto http://localhost:3000). SCREENSHOT_DIR permite guardar capturas. Las pruebas usan un contexto aislado del navegador; no alteran los datos del perfil personal.

`tests/auth.mjs` verifica entrada, validaciones, tres roles, restricciones de navegación, sesiones, salida, registro pendiente, activación global, posterior acceso del comerciante y pantallas móviles. `tests/navigation.mjs` verifica las seis rutas del comerciante, layouts persistentes, assets y menú móvil.

`tests/admin.mjs` comprueba el alta administrativa, resumen, edición validada, RUC duplicado, cancelación de desactivación, revocación de sesión abierta, reactivación, persistencia tras recargar, filtros, paginación y menú móvil. Las cifras se calculan desde los registros locales; no se simulan los 48 comercios del diseño ni una validación con SUNAT.

## Administrador de negocio

Vistas basadas en las ocho referencias de Figma: dashboard, clientes, catálogo, historial de ventas, venta en cuotas, venta con pago único, obligaciones y registro de cobro. Las rutas nuevas son `/negocio/ventas/nueva`, `/negocio/ventas/pago-unico` y `/negocio/cobros/registro?obligacion=ID`. La cabecera conserva la información de la sesión sin barra de búsqueda superior.

Los clientes y productos permiten alta, edición, búsqueda y cambios de estado. Las ventas permiten seleccionar artículos y cliente, simular ambas modalidades, validar el crédito y guardar el cronograma. Los cobros calculan el total exigible a la fecha elegida, rechazan pagos parciales/excedentes y liberan únicamente el capital amortizado. Se liquidan juntas las obligaciones impagas del cliente hasta el vencimiento seleccionado. No se registran pagos futuros ni prepagos desde esta vista. Las ventas conservan precios y tasas pactados aunque se edite después el catálogo o cliente.

`modules/merchant/domain/models.ts` define los datos y el contrato `MerchantService`; `application/merchant-service.ts` selecciona el adaptador. `infrastructure/local-merchant-service.ts` valida la sesión STORE_ADMIN y el negocio antes de cada operación y guarda los datos con la clave `finez.demo.merchant.v1.<storeId>`. Solo `store-demo` incluye ejemplos; otros negocios comienzan sin clientes, productos ni ventas. Los borradores no se guardan; las operaciones confirmadas sobreviven a una recarga. El formato local versionado no es una base de datos ni ofrece transacciones entre pestañas.

La simulación usa Decimal.js con 40 dígitos de trabajo y la política provisional descrita en `docs/REGLAS_FINANCIERAS.md`: precios de lista pactados menos inicial, días 30E/360, capitalización de gracia y método francés con ajuste de centavos en la última cuota. Es una vista previa académica, sin validación de topes vigentes ni cálculo de TCEA. El horario de corte se representa al final del día; la entrada de compras usa fechas, no horas. El listado por cliente muestra obligaciones actuales; no genera todavía snapshots contractuales al corte.

El backend deberá aplicar la autorización, transacciones y prevención de concurrencia, validar tasas y topes, generar listados al corte y auditar operaciones. La configuración del negocio y el portal del cliente siguen fuera de estas ocho vistas.

`tests/merchant.mjs` verifica las ocho vistas y el recorrido cliente/artículo → venta en cuotas/pago único → cobro, incluyendo límite insuficiente, rechazo de pago parcial, capital liberado, persistencia y separación entre negocios. `tests/merchant-finance.test.ts` verifica los casos académicos, tasa cero, cierre del cronograma, ciclos y fechas límite. Las ayudas contextuales de los campos administrativos se adaptaron al contrato `hint` del nuevo login.