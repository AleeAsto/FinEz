# AGENTS.md — FinEz

## Objetivo y prioridades
Implementar una aplicación web funcional para el curso SI642 Finanzas e Ingeniería Económica (2026-20, UPC). Entrega próxima: priorizar el ciclo completo de crédito y cobro, no funcionalidades decorativas. Trabajar sobre el repositorio existente de Next.js; no reinicializarlo ni cambiar el stack sin necesidad.

## Fuentes y orden de autoridad
1. `docs/Enunciado.pdf` (enunciado oficial; puede tener otro nombre): requisitos obligatorios, especialmente páginas 2–3, 5 y Anexo A, página 8.
2. `docs/REQUISITOS.md`: alcance final acordado.
3. `docs/REGLAS_FINANCIERAS.md`: modelo, convenciones provisionales y pruebas; revisar `docs/Informe-FinEz.pdf` (o nombre original), secciones 6.1, 6.3 y 6.4.
4. `docs/ARQUITECTURA.md`: decisiones técnicas.
5. Figma: https://www.figma.com/design/Sb62Qvpb9o6Ku9FdDTQ1RE/Sin-t%C3%ADtulo?node-id=0-1 — referencia visual, NO autoridad para cifras ni reglas financieras. Los PDF pueden estar ignorados por Git; no asumir que existen en un clon.

Si hay contradicciones, prevalece el enunciado. Documentar las discrepancias y aplicar las convenciones provisionales explícitas de REGLAS_FINANCIERAS.md para avanzar; no presentar esas decisiones como mandatos del profesor. No copiar resultados de mockups ni del informe sin verificarlos.

## Figma
Usar MCP en modo lectura. Inventariar los frames y páginas, con sus identificadores y rutas, en `docs/FIGMA_MAP.md`; extraer componentes y tokens comunes en `docs/DESIGN_SYSTEM.md`. Consultar los frames relevantes por módulo, evitar llamadas redundantes y reutilizar referencias. Si el MCP alcanza su límite, trabajar con capturas exportadas y anotar qué falta verificar. No modificar Figma. Excluir los cinco frames de Reportes (43:5901, 43:6376, 43:6912, 43:8252, 43:8682). Identificar el nuevo frame de Listados de pago al corte en Ventas; su ID no está confirmado aquí.

## Reglas de trabajo
- Next.js App Router, React, TypeScript, Tailwind, Supabase/PostgreSQL/Auth, Decimal.js, Zod, Lucide, Vitest. Revisar package.json y lockfile antes de instalar. No usar --force ni --legacy-peer-deps.
- Monolito modular de tres capas. Motor financiero puro y centralizado. El servidor valida y recalcula antes de persistir.
- Tres roles: administrador global, administrador de negocio, cliente de consulta. Un administrador puede gestionar varios negocios. Verificar permisos e identidad en servidor y RLS; nunca confiar en storeId o role del navegador.
- No inventar datos ni usar mocks como implementación final. Persistir ventas, cronogramas, cortes y pagos. Semillas de demostración claramente identificadas y solo datos ficticios.
- No almacenar contraseñas en tablas de la app, no publicar secretos ni .env.local. No utilizar credenciales reales en semillas ni documentación. No deshabilitar RLS para resolver errores.
- No crear módulo Reportes, landing page, inventario, impuestos, pasarela de pagos, scoring o IA dentro del producto. Omitir exportaciones, gráficos avanzados y prepago del MVP; no ocultar esta limitación si el informe promete prepago.
- Configuración de negocio contiene valores por defecto para nuevos clientes; las condiciones de cada cliente y de cada operación son independientes e históricas.
- Interfaz en español; fechas comprensibles, moneda por cliente; ayuda electrónica en cada campo de diálogo (incluidos campos no financieros). Sin botones falsos ni certificaciones inventadas.
- Mantener archivos de otros integrantes; no borrar cambios existentes, no ejecutar comandos destructivos, no hacer push sin autorización. No crear repositorios Git anidados.

## Secuencia de ejecución (avanzar en bloques verificables)
1. Inspeccionar repo, dependencias, PDFs y Figma. Crear inventario y plan breve. Revisar discrepancias financieras.
2. Crear migraciones, esquema, RLS, autenticación y semillas. Proporcionar .env.example y pasos de configuración si faltan credenciales. No afirmar que Supabase está conectado si no lo está.
3. Implementar motor financiero y pruebas unitarias con valores recalculados.
4. Crear layouts comunes, CRUD clientes/productos/negocios y defaults. Implementar roles y acceso del cliente.
5. Implementar venta a crédito, cronogramas, validación de cupo, listados al corte automáticos.
6. Implementar cobro, mora, imputación y actualización de estados; portal cliente y administrador global.
7. Completar dashboard mínimo, ayuda contextual, pruebas de integración y build. Actualizar README, instrucciones de demo y limitaciones.

## Definición de terminado
- Cada flujo P0 funciona con base de datos real y autorización; una recarga conserva los registros.
- `npm run build`, verificación TypeScript, lint (según scripts del repo) y pruebas Vitest se ejecutan y reportan resultados reales.
- Dos juegos de datos completos de ejemplo, con cálculo independiente y explicación de las diferencias con el informe. Pruebas de aislamiento entre negocios y usuarios.
- No afirmar que una función está lista si solo se diseñó. Registrar lo pendiente y bloqueos concretos.
- Mantener `docs/AI_USAGE.md` con herramienta, fecha, tarea solicitada, aportes aceptados, cambios/correcciones y razones. El grupo debe completar el integrante responsable y el porcentaje real de apoyo, no inventarlo (enunciado, apartado 10).
