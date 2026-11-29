# FinEz: mapa de Figma

Consulta MCP de solo lectura: 28/11/2026. Archivo: [FinEz](https://www.figma.com/design/Sb62Qvpb9o6Ku9FdDTQ1RE/Sin-t%C3%ADtulo?node-id=0-1). Página `Page 1`, nodo `0:1`. Inventario obtenido de la página completa; contexto de diseño y captura obtenidos para los frames marcados con **sí**. No se modificó Figma.

## Revisión posterior del comerciante — 29/11/2026

Revisión individual en Chrome del usuario, autorizada y de solo lectura. Se comprobó el inventario de Page 1 y se abrieron visualmente Inicio `1:371`, Clientes `1:789`, Cobros `43:608` y `43:1491`, Catálogo `43:1039` y `43:1862`, Ventas `43:2402`, `43:2766` y `43:3310`, Listados `51:10791`, Configuración `43:4329`, `43:4659`, `43:4981`, `43:5306` y `43:5641`, y Habilitar portal `43:9451`. Esta revisión visual no es una nueva extracción MCP de componentes/tokens ni revisión de los otros roles.

Se mantienen las adaptaciones de alcance: solicitudes de negocio sujetas a aprobación global; baja de negocios y escritura de topes exclusivas del global; cuentas de clientes por DNI según el flujo actual, sin reemplazar credenciales existentes; sin prepago («Adelantar» en Inicio), exportaciones o Reportes. Mi cuenta muestra guardado de datos personales y cambio voluntario de contraseña, distintos de la recuperación por correo excluida. Los medios de cobro del informe son Efectivo/Tarjeta/Transferencia; no copiar la billetera del mockup como opción sin contrato de backend. Propuesta operativa con activadores en PENDIENTES.md, pendiente de aprobación, sin cambios de implementación.

Implementación posterior aprobada: `modules/businesses/presentation/merchant-settings.tsx` reúne las cuatro pestañas de Configuración; `conditions-editor.tsx` comparte campos de tasas/calendario con Clientes; `customer-activity.tsx`, `statement-list.tsx`, `liquidation.tsx` y `payment-detail.tsx` completan las consultas. Se conservaron las adaptaciones descritas y se verificó escritorio/móvil con API aislada; el flujo autenticado remoto requiere migración 009. Estado real en PENDIENTES.md.

## Pantallas y destinos

Las rutas de detalle son destinos previstos, no rutas implementadas. Esta etapa solo monta las seis páginas principales y las referencias de autenticación, administrador global y cliente.

| Nodo | Frame actual | Destino / módulo | Contexto y captura |
| --- | --- | --- | --- |
| `1:371` | Dashboard General - FinEz Web | `/negocio/inicio` | sí |
| `1:789` | Clientes y Límites - FinEz Web | `/negocio/clientes` | sí |
| `43:608` | Cobros — Obligaciones pendientes | `/negocio/cobros` | inventario |
| `43:1491` | Cobros — Registro de cobro | Cobros, posterior | inventario |
| `43:1039` | Productos y servicios — Catálogo | `/negocio/productos` | inventario |
| `43:1862` | Productos y servicios — Registro de artículo | Catálogo, posterior | inventario |
| `43:2402` | Ventas a crédito — Historial | `/negocio/ventas` | inventario |
| `43:2766` | Ventas a crédito — Nueva venta | Ventas, posterior | inventario |
| `43:3310` | Ventas a crédito — Pago único | Ventas, posterior | inventario |
| `51:10791` | Html → Body: **Listados de pago al corte** | Ventas, pestaña posterior | sí |
| `43:4329` | Configuración — Nuevo negocio | Configuración, posterior | inventario |
| `43:4659` | Configuración — Mis negocios | `/negocio/configuracion` | sí |
| `43:4981` | Configuración — Condiciones de crédito | Configuración, posterior | inventario |
| `43:5306` | Configuración — Tasas de interés | Configuración, posterior | inventario |
| `43:5641` | Configuración — Mi cuenta | Configuración, posterior | inventario |
| `43:7419` | Portal del cliente — Detalle de compra | Portal, posterior | inventario |
| `43:7896` | Portal del cliente — Mi cuenta | `/portal` | sí |
| `43:9183` | Autenticación — Inicio de sesión | `/login` | sí |
| `43:9302` | Registro — Crear primer negocio | `/registro` | inventario |
| `43:9451` | Clientes — Habilitar acceso al portal | Clientes, posterior | inventario |
| `44:9753` | Administración global — Negocios registrados | `/admin/negocios` | sí |
| `44:10176` | Administración global — Desactivar negocio | Administración global, posterior | inventario |
| `44:10449` | Administración global — Registrar negocio | Administración global, posterior | inventario |

Otros elementos raíz: `44:10782` (image 1), `44:10785` (image 2), `44:10787` (TOMAR EN CUENTA), `44:10789` (image 3). Son referencias de lienzo, no pantallas/rutas.

Los cinco frames antiguos de Reportes no aparecen en el inventario consultado. Se excluyen expresamente `43:5901`, `43:6376`, `43:6912`, `43:8252`, `43:8682`. No hay ruta ni entrada de menú de Reportes.

## Componentes compartidos identificados

El archivo usa principalmente frames, textos y vectores anidados. Las repeticiones visuales identificadas no implican componentes publicados ni correspondencias Code Connect; no se recibió ningún mapeo Code Connect en el contexto consultado.

- Sidebar: variante inicial `1:738` / `35:532`, 288 px; variante con marca F e iconos `43:4919`, 256 px. Se adopta la segunda en todas las páginas del negocio, según la preferencia del usuario.
- Marca F/FinEz: `43:4921`–`43:4928`; selector de negocio: `43:4929`–`43:4936`.
- Navegación con iconos: `43:4939`–`43:4974`; cierre de sesión inferior: `43:4975`–`43:4980`.
- Header de 64 px: `43:4898`; variante sin búsqueda con contexto de negocio y usuario: `51:11083`–`51:11100`. Se usa esta composición, con el nombre temporal Carlos Mendoza consistente con Configuración.
- Título de módulo: 24/32 o 28/36, peso 700; tarjetas blancas de 12 px; botones principales azul marino de 8 px; selectores sobre fondo azul claro.
- Portal: header horizontal y contenido sin sidebar del comerciante. Administración global: identidad/entorno propios. Autenticación: tarjeta de dos columnas con panel institucional azul.

## Correspondencia con código

| Diseño | Implementación |
| --- | --- |
| Sidebar + marca + selector | `components/layouts/sidebar.tsx`, `components/ui/brand.tsx`, `components/layouts/business-selector.tsx` |
| Menú e indicador activo | `components/layouts/navigation.tsx`, `modules/businesses/presentation/navigation.ts` |
| Header sin búsqueda | `components/layouts/header.tsx` |
| Composición persistente | `app/(merchant)/negocio/layout.tsx`, `components/layouts/merchant-shell.tsx` |
| Página básica | `components/ui/module-page.tsx`, `components/ui/module-placeholder.tsx` |
| Iconos originales | `public/figma/*.svg`, `components/ui/figma-icon.tsx` |

## Adaptaciones deliberadas

1. Se unifica la variante de 256 px con iconos. Las pantallas antiguas de 288 px no se reproducen como layouts distintos.
2. Header sin búsqueda por instrucción explícita del usuario. Se omiten indicadores de conexión, certificaciones y estados financieros porque todavía no existen esas funciones.
3. Secciones con título y placeholder discreto: sin KPIs, tablas, cifras, formularios, acciones de venta ni cobro. El título Inicio sustituye Dashboard General.
4. Selector nativo accesible con un único negocio temporal. No simula cambios de negocio ni inventa negocios adicionales.
5. Mi cuenta pertenece a Configuración y no tiene entrada independiente en el sidebar. El avatar navega a Configuración. Cerrar sesión se muestra en rojo (texto e icono) y permanece deshabilitado hasta implementar autenticación; no se simula un logout.
6. Móvil: menú modal con Escape, cierre al navegar y foco administrado por `dialog`; adaptación añadida porque los frames consultados son de escritorio.
7. Actualización 29/11/2026: `/portal` implementa la composición del frame `43:7896` con datos reales, encabezado horizontal y selector de contexto compacto. Se añaden adaptación móvil, estados vacíos y consulta de cronogramas en diálogo. Los listados históricos siguen disponibles bajo las pestañas. Se omite la exportación por alcance del MVP y los valores de ejemplo del diseño se sustituyen por los contratos y movimientos del cliente; no se simulan fechas de sincronización ni importes moratorios definitivos. El detalle modal es una adaptación de la funcionalidad existente; no se afirma haber reproducido el frame independiente `43:7419`.

## Fuentes académicas y diferencias

Leídos `AGENTS.md`, `docs/AGENTS.md`, REQUISITOS, REGLAS_FINANCIERAS, ARQUITECTURA, `Enunciado.pdf`, `SI642_2026-20_Grupo5_NombreDelProyecto.pdf` y `Grupo_5_7691 (1).pdf` (retroalimentación). El diseño vigente proviene de Figma y las instrucciones del usuario, no de las capturas antiguas del informe.

La retroalimentación solicita ayuda electrónica en cada campo de formularios y catálogo, montos decimales, tasas compensatoria/moratoria por cliente e independencia del administrador global. Esta etapa contempla la ruta de catálogo y separación visual de roles; las demás observaciones se aplicarán cuando exista la funcionalidad correspondiente. El informe todavía presenta diferencias sobre precio base, prepago y resultados de ejemplo; ninguna se convierte en lógica ni dato de interfaz en esta etapa.
