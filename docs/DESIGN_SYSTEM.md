# FinEz: sistema de diseño de la etapa visual

Actualización 29/11/2026: el portal usa `CustomerShell` y `CustomerPortal` en `modules/customer/presentation`, con estilos acotados por prefijo `c-` en `app/customer.css`. Se conserva el header horizontal de 80 px, ancho máximo de 1280 px y tarjetas de 12 px del frame `43:7896`. `BusinessSelector` incorpora una variante compacta y los iconos del portal se registran en `FigmaIcon` con sus dimensiones SVG originales. El detalle usa `dialog` nativo y las pestañas admiten flechas, Home y End.

Fuente: contexto de diseño y capturas MCP de `43:4659` (Configuración), `51:10791` (Ventas/listados), contrastados con Inicio, Clientes, Autenticación, Portal y Administración global. Consultado el 28/11/2026. Véase FIGMA_MAP.md para el inventario y las adaptaciones acordadas.

## Tokens de color

Centralizados en `app/globals.css`; `@theme inline` los expone como utilidades Tailwind CSS 4. No se añade configuración ni dependencias de Tailwind.

| Variable CSS / utilidad Tailwind | Valor | Uso |
| --- | --- | --- |
| `--background` / `bg-background` | `#f8f9ff` | Fondo de la variante elegida |
| `--surface` / `bg-surface` | `#ffffff` | Sidebar, header, contenido |
| `--foreground` / `text-foreground` | `#00152a` | Títulos y avatar |
| `--primary` / `bg-primary` | `#102a43` | Marca, menú activo, botones |
| `--primary-hover` | `#1b3a57` | Hover de acción principal |
| `--accent` / `text-accent` | `#00639b` | Contexto, foco, etiquetas |
| `--danger` / `text-danger` | `#dc2626` | Cerrar sesión |
| `--muted` / `text-muted` | `#475569` | Texto secundario |
| `--subtle` / `text-subtle` | `#94a3b8` | Metadatos futuros |
| `--soft` / `bg-soft` | `#eff4ff` | Selector y hover |
| `--border` / `border-border` | `#e2e8f0` | Bordes discretos |

Otros colores observados, reservados y sin semántica financiera implementada: éxito `#059669`/`#ecfdf5`, error `#b91c1c`/`#fef2f2`, aviso naranja. No se crean estados ni indicadores ficticios. Los frames iniciales usan fondo `#f7fafd`, texto `#000f22` y primario `#0d253f`; se normalizan a la variante seleccionada.

## Tipografía

Plus Jakarta Sans, cargada con `next/font/google`, subset latin y `display: swap`; archivos servidos por Next, sin solicitudes a Google desde el navegador. Fallback Arial/sans-serif. Idioma HTML `es`. No hay cambio automático a modo oscuro: Figma solo proporciona esta variante clara.

| Elemento | Tamaño / interlineado | Peso | Tracking |
| --- | --- | --- | --- |
| Marca FinEz | 22/28 px | 700 | -0.55 px |
| Título módulo | 28/36 px (24/32 móvil) | 700 | -0.7 px (-0.6 móvil) |
| Navegación | 14/20 px | 400 | normal |
| Botón | 14/20 px | 600 | normal |
| Nombre de usuario | 12/15 px | 500 | normal |
| Contexto / subtítulo | 12/16 px | 400–600 | normal |
| Etiqueta comercio | 11/14 px | 700 | 0.55 px, mayúsculas |

## Geometría y espaciado

- Sidebar: `--sidebar-width: 256px`, fijo en escritorio. Header: `--header-height: 64px`, sticky; el contenido se desplaza bajo él.
- Padding sidebar: 12 px; marca: 20 px; filas: 12 px horizontal y 8 px vertical, gap 12 px, separación 2 px, altura mínima 36 px.
- Contenido: 32 px escritorio, 16 px móvil. Separación título/contenido: 24 px. Se adapta al ancho disponible, sin posiciones absolutas copiadas del prototipo.
- Radios: 4 px etiquetas, 8 px botones/selector/navegación/marca, 12 px tarjetas, círculo completo avatar.
- Bordes: 1 px, discretos y basados en `--border`. El placeholder tiene altura mínima 384 px en escritorio y 288 px móvil; su tamaño es una adaptación de esta etapa.
- Sombras: `shadow-panel` = `0 1px 2px rgb(0 0 0 / 5%)`; `shadow-sidebar` = `0 1px 4px rgb(0 0 0 / 4%)`; `shadow-header` = `0 1px 8px rgb(0 0 0 / 4%)`.

## Iconografía y assets

Se descargan y sirven localmente los SVG originales de Configuración y del header de Listados al corte, manteniendo sus dimensiones raíz; no se usan URLs temporales de Figma en ejecución. La marca F/FinEz es texto y formas de CSS, como en el frame fuente.

| Archivo en `public/figma/` | Nodo original | Dimensiones px | Posición |
| --- | --- | --- | --- |
| `home.svg` | `43:4941` | 15 × 15 | Inicio |
| `customers.svg` | `43:4946` | 20 × 10 | Clientes |
| `sales.svg` | `43:4951` | 15 × 16.6667 | Ventas |
| `payments.svg` | `43:4956` | 18.3333 × 13.3333 | Cobros |
| `products.svg` | `43:4961` | 16.6667 × 16.6667 | Productos |
| `settings.svg` | `43:4971` | 16.75 × 16.6667 | Configuración |
| `logout.svg` | `43:4977` | 15 × 15 | Cierre de sesión deshabilitado; color adaptado a rojo a petición del usuario |
| `avatar.svg` | `43:4917` | 12 × 12 | Avatar del header, enlazado a Configuración |
| `store.svg` | `51:11085` | 15.0704 × 13.5 | Contexto de negocio en header |
| `business-selector.svg` | `43:4936` | 7.5 × 14.9167 | Selector |

`FigmaIcon` concentra archivos y medidas. Iconos decorativos con alt vacío y aria-hidden; las etiquetas de enlaces y botones proporcionan el nombre accesible. El estado activo usa blanco mediante filtro CSS; el inactivo usa tono oscuro coherente, sin modificar los SVG. Lucide React instalado se utiliza solo para los controles móviles Menu/X añadidos fuera del diseño de escritorio.

Este componente usa `img` para conservar las medidas originales, incluidas las fracciones. La excepción de ESLint para `@next/next/no-img-element` se limita a `components/ui/figma-icon.tsx` en la configuración, sin comentarios de supresión dentro del componente.

## Navegación, botones y formularios

- `next/link` y rutas reales. `usePathname` calcula `aria-current="page"` y la apariencia activa para la ruta exacta y futuros descendientes, respetando límites de segmento.
- Layout de negocio compartido y persistente. No se inserta sidebar/header en cada página.
- Menú activo: fondo primary, texto/icono blanco. Inactivo: texto muted; hover soft. Foco visible azul con offset de 4 px y enlace para saltar al contenido.
- Botón principal: primary, texto blanco semibold, radio 8 px, padding 20/12 px. No se muestran acciones CRUD pendientes.
- Selector nativo con etiqueta accesible y un solo negocio de referencia; no hay búsqueda ni formularios de datos.
- Cierre de sesión deshabilitado explícitamente, con título explicativo. Su implementación depende de autenticación real.
- Al crear formularios en etapas posteriores, cada campo deberá tener ayuda electrónica visible o accesible conforme a la retroalimentación. Los tokens de esta etapa no implican que existan formularios ni validaciones.

## Reutilización y límites

`Brand`, `FigmaIcon`, `ModulePage`, `ModulePlaceholder`, `Navigation`, `BusinessSelector`, `Sidebar`, `Header`, `MerchantShell` y `ReferenceShell` concentran la presentación compartida. Evitar copiar clases entre páginas; incorporar variantes al componente cuando haya una necesidad real. No hay biblioteca de formularios, tablas, botones de negocio ni abstracciones de persistencia anticipadas.
