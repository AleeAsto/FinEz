# Registro de apoyo de IA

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
