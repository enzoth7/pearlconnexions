# MCP del dashboard para ChatGPT

**06/12/2026.** Joel puede conectar su ChatGPT al dashboard y consultarlo en lenguaje natural ("¿qué acciones están vencidas?", "¿cómo va mantenimiento en Sapphire?", "¿qué facturas no se cobraron?"). También puede pedir algunos cambios. **No se cotiza aparte:** entra en el proyecto (Enzo se lo dijo a Joel por llamada).

- **URL del conector:** `https://dashboardpc.vercel.app/mcp`
- **Código:** `dashboard/server/mcp.mjs` (HTTP y login) y `dashboard/server/mcp-tools.mjs` (herramientas). En Vercel son las funciones `api/mcp.js` y `api/oauth-protected-resource.js`. La pantalla de permiso está en `/oauth/consent`.

## Cómo funciona el acceso

1. ChatGPT llama a `/mcp`, recibe un 401 y lee `/.well-known/oauth-protected-resource/mcp`. Ahí figura el servidor OAuth de Supabase del proyecto.
2. ChatGPT se registra solo (registro dinámico de clientes) y manda a Joel a `/oauth/consent`. Si no tiene sesión iniciada, pasa antes por el login.
3. Joel toca **Allow access**. Supabase emite un token de Joel y ChatGPT lo usa en cada consulta.
4. El MCP actúa **como Joel**, con sus mismos permisos (RLS, `can_use_finance()`). Todo cambio queda en el activity log a su nombre.

**Solo el rol director puede conectarse** (`ALLOWED_ROLES` en `mcp.mjs`). Si un manager lo intenta, la pantalla de permiso solo le deja cancelar y el servidor lo rechaza. Para abrirlo a otros roles hay que cambiar esa lista y la pantalla.

## Qué puede hacer

**Leer (todo):**
- `dashboard_overview`: resumen del día. Incluye acciones vencidas o por vencer, mantenimiento abierto y escalado, incidentes y riesgos, reportes mensuales de QA, mensajes nuevos de la web, vencimientos de HR y de los controles de seguridad, vacantes y, si Joel tiene acceso a Finanzas, facturas por mes e impagas.
- `list_workbook_actions` y `get_workbook_action`: el workbook con el mismo estado calculado que muestra el dashboard (Overdue, Awaiting sign-off…).
- `list_data_tables` y `query_table`: cualquiera de las 57 tablas, con filtros, orden y conteos.
- `search` y `fetch`: búsqueda por nombre, título o referencia, con el formato que ChatGPT pide para conectores.

**Editar (lo más importante):**
- Workbook: crear acción, cambiar estado, prioridad o deadline, agregar review y hacer sign-off.
- Mantenimiento: cambiar el estado del trabajo (con las mismas validaciones que el formulario) y agregar notas de seguimiento a trabajos, incidentes y riesgos.
- Mensajes de la web: cambiar el estado y agregar una nota interna.
- Vacantes por casa (las que muestra la web).
- Recruitment: etapa, entrevista, referencias, DBS y notas.
- Aprobar un reporte mensual de QA.

ChatGPT pide confirmación antes de cada cambio, y las instrucciones del servidor también le exigen confirmar.

**Nunca sale:** los datos bancarios de Pearl (`account_number`, `sort_code`). Se filtran incluso dentro del activity log. Tampoco se puede borrar nada desde el MCP.

## Activación (hecha el 06/12)

Enzo activó en Supabase (proyecto pearlconnexions): Authentication › OAuth Server encendido, Authorization path `/oauth/consent` y Dynamic client registration. El Site URL es `https://dashboardpc.vercel.app`. El dashboard está publicado con el MCP (commit `51d0859`). No hace falta ninguna variable nueva en Vercel; si algún día se usa un dominio propio, se carga `PEARL_MCP_PUBLIC_URL`.

Para revisar los clientes que se registraron (ChatGPT y otros): Supabase › Authentication › OAuth Server › Clients. Se puede revocar uno desde ahí.

## Pasos para Joel (en inglés, para el mail)

> In ChatGPT, open **Settings › Apps & Connectors** (on some plans it is under **Developer mode** or **Plugins › Add custom MCP server**). Create a new connector with:
> - Name: Pearl dashboard
> - URL: `https://dashboardpc.vercel.app/mcp`
> - Authentication: OAuth
>
> ChatGPT will open the Pearl dashboard. Sign in with your usual account and press **Allow access**. Then, in any chat, turn on the Pearl dashboard connector and ask, for example, "What needs my attention today?"

**Ojo con el plan de ChatGPT:** los conectores propios y las herramientas que editan dependen del plan (Plus, Pro, Business) y del modo desarrollador. Los nombres de los menús cambiaron durante 2026. Si Joel no ve la opción, hay que fijarse qué plan tiene.

## Verificado el 06/12

- 168 pruebas, lint y build OK. Las pruebas cubren: mismo estado y referencias que el workbook, bloqueo de datos bancarios, reglas de mantenimiento, vuelta del login a la pantalla de permiso y pantalla de permiso para director y no director.
- Contra la base real, en modo solo lectura: las herramientas de lectura responden bien (35 acciones abiertas, 6 trabajos de mantenimiento, 57 tablas) y no se filtran datos bancarios.
- En local: `/mcp` sin token o con token inválido responde 401 con la cabecera OAuth correcta, y la API privada sigue protegida.
- En producción (06/12): la metadata OAuth responde con `https://dashboardpc.vercel.app/mcp`, `/mcp` sin token devuelve 401 con la cabecera correcta, la pantalla `/oauth/consent` carga, y el login y la API privada siguen funcionando.
- Ediciones (06/12): las 10 operaciones se corrieron como Joel en una transacción revertida y todas funcionaron. El activity log registró cada cambio y la base quedó intacta.
- OAuth en producción (06/12): el registro dinámico responde 201 y la autorización con PKCE redirige a `https://dashboardpc.vercel.app/oauth/consent`. El cliente de prueba se borró.
- **No probado todavía:** la conexión real desde ChatGPT con la cuenta de Joel.
