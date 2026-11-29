# FinEz

Aplicación de gestión comercial de créditos con Next.js 16, React 19, TypeScript y Supabase.

## Ejecutar

Requiere Node.js 24 y un proyecto Supabase configurado.

```powershell
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Completa las variables de `.env.local` antes de iniciar; si el archivo ya existe, consérvalo. La configuración, migración y creación interna del administrador global se explican en [docs/SUPABASE.md](docs/SUPABASE.md).

Abre [FinEz](http://localhost:3000). El acceso es mediante una cuenta real de Supabase Auth, por correo y contraseña. No hay cuentas automáticas, contraseñas públicas ni persistencia local de demostración. El archivo de entorno y la clave privilegiada no se comparten en Git.

## Estado

Autenticación SSR, contextos por identidad y administración global de negocios utilizan Supabase. Las solicitudes públicas requieren habilitación global. Las membresías y asociaciones verificadas determinan el acceso; conocer un correo no vincula una ficha de cliente.

El backend financiero ya cuenta con migraciones, RLS y operaciones transaccionales para clientes, condiciones, catálogo, ventas, cronogramas, cortes y cobros. Las vistas leen y guardan mediante la API; las operaciones se recalculan en PostgreSQL. El portal consulta exclusivamente datos vinculados a su identidad.

**Puesta en marcha pendiente:** aplicar las migraciones, registrar topes vigentes y habilitar Cron en el Supabase del equipo. La comprobación remota de esta revisión devolvió HTTP 401; los tests locales no equivalen a despliegue. Consulta [el contrato y despliegue del backend](docs/BACKEND_FINANCIERO.md) y [los pendientes reales](docs/PENDIENTES.md).

Consulta la revisión de integración y sus límites en [docs/REVISION_INTEGRACION.md](docs/REVISION_INTEGRACION.md).

## Comprobaciones

```powershell
npm run build
npx tsc --noEmit
npm run lint
npx vitest run
```

Las pruebas de navegador requieren Playwright y Edge disponibles. Las credenciales de las pruebas autenticadas se proporcionan por entorno, sin valores predeterminados ni creación automática de cuentas. Instrucciones en [docs/REVISION_INTEGRACION.md](docs/REVISION_INTEGRACION.md).

La recuperación de contraseña por correo queda fuera del alcance. Estado, fórmulas y prioridades actuales: [docs/PENDIENTES.md](docs/PENDIENTES.md).
