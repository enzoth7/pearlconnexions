# Pearl Connexions · estado actual

**Última actualización: 06/12/2026.** Este archivo es la fuente de verdad sobre qué se está haciendo y hacia dónde va el proyecto. Se actualiza después de cada reunión o mail relevante con Joel. Lo que no esté acá ni en [HISTORIAL.md](../4-historial/HISTORIAL.md) de los últimos dos meses se considera antecedente, no acuerdo vigente.

## En una línea

Empezó en mayo de 2026 como un dashboard de QA en Excel pedido por Fiverr. Hoy son dos productos web para Pearl Connexions: **la web pública** y **un portal interno (dashboard)** que reúne Leadership Workbooks, QA, HR, Finanzas y Mantenimiento.

## Próximo hito

**La reunión del viernes 04/12 no se hizo**; falta reagendarla. La meta era **salir en vivo el lunes 07/12**. El resumen no aclara si la salida es la web, el inicio de la prueba de QA o ambas; la web ya quedó aprobada para publicarse cuando se hagan los cambios de privacidad. Antes de esa reunión, Joel repasa con Renee las preguntas del reporte mensual de QA. Joel quedó en mandar por mail las notas y los cambios de la reunión del 27/11 ([notas](../4-historial/HISTORIAL.md#reunion-2026-11-27)).

Lo que se acordó el 27/11, repartido según quién lo hace (el resumen de la reunión pone todo a nombre de Joel):

**Enzo (desarrollo):**

- ~~Web: fotos exteriores, direcciones, handbooks, Children's Home «coming soon», feedback a HR, Hematite como casa.~~ **Hecho el 27/11 en Figma y en código** (sin commit). Detalle de frames en [figma-changes-log.md](../../figma-changes-log.md) §7.
- Web + dashboard: Careers y vacantes por casa leídos del dashboard. **Hecho y aplicado en la base el 27/11, publicado el 03/12.** Falta que Joel suba los roles.
- ~~Vaciar el bucket público `house-guides`.~~ **Hecho el 28/11** con OK de Enzo: se borraron los cuatro handbooks y las URL directas dejaron de responder. Las copias siguen en `assets/3-documentos-pearl/casas/`.
- ~~**Publicar la web.**~~ **Publicadas web y dashboard el 03/12** (commit `a0bc1c2`, push a main). El script `dashboard/scripts/provision-house-managers.mjs` quedó fuera del commit porque tiene la contraseña inicial escrita.
- **Formularios de contacto y feedback:** se guardan en el dashboard (Messages). La migración `20261128120000_website_messages.sql` quedó aplicada el 28/11 y los permisos probados. Publicado el 03/12. Falta dar acceso a HR y operations desde Settings › Users, y el dominio de envío en Resend para avisar por mail.
- ~~Mantenimiento: fotos antes/después, mail a admin y escalamiento.~~ **Hecho el 28/11** (sin commit, migración `20261128190000_maintenance_photos_escalation.sql` aplicada). Los mails a admin no salen hasta que haya dominio en Resend (`RESEND_API_KEY`, `PEARL_EMAIL_FROM`); destinatario `PEARL_MAINTENANCE_EMAIL` (por defecto admin@) y, para escalamientos, `PEARL_ESCALATION_EMAIL` (por defecto el mismo). Falta confirmar con Joel a quién se escala.
- ~~Permisos: nombrar support managers en las acciones.~~ **Hecho el 28/11**: permiso «Add support managers» (Workbook actions), apagado por defecto y lo da el director (activado el 29/11 para Zulaikha, Renee, Mike, Ruben, Shabana y Simmone); sirve para colegas con acceso al Workbook. Los lead managers se siguen cambiando con «Reassign actions», limitado al propio equipo. Quien tiene «Add actions» sin «Reassign actions» ya puede crear acciones propias (29/11, migración `20261129090000_creator_owns_new_action.sql`).
- Logins y permisos de los managers y los deputies: QA, workbook y mantenimiento. **El 05/12 se aplicó la propuesta de accesos** con `dashboard/scripts/activate-managers.mjs`, que corrió Enzo: 10 de 10 OK (Zulaikha, Renee, Simmone, Ruben, Mike y los 5 house managers). Todos ya tenían login, así que no se cambió ninguna contraseña. Faltan Shabana Haroon (officeco@, sin propuesta), Emerald/TBH, Joseph Maye (no figura en la lista de managers), los deputies y borrar «Test User». Detalle en [accesos-managers.md](dashboard/accesos-managers.md). Borrador de mail a Joel en Gmail («Re: Meeting», reescrito el 05/12): reunión el **viernes 11/12 a las 11:30 de Londres**, cambios, manual en PDF, link de NotebookLM, lista de quién puede entrar con la contraseña temporal, propuesta de que Sapphire y Onyx completen el reporte de noviembre antes del viernes, y pendientes (dominio, deputies, preguntas de QA, factura). Enzo completa el link de NotebookLM y la contraseña, adjunta el PDF y lo manda.
- ~~Organigrama: los house leads reportan a Zulaikha.~~ **Hecho el 28/11**, solo en el dibujo (no cambia permisos ni reporting lines): las casas de Supported Living cuelgan de Zulaikha, que figura como Registered Manager. Hematite sigue bajo Supported Accommodation; confirmar con Joel.
- **MCP del dashboard para el ChatGPT de Joel: hecho y publicado el 06/12** (commit `51d0859`). Lee todo el dashboard con los permisos de Joel y edita lo más importante (workbook, estado de mantenimiento, mensajes, vacantes, recruitment, aprobar QA). El login es OAuth con Supabase y una pantalla de permiso en `/oauth/consent`. Solo el director puede conectarse. El OAuth Server de Supabase quedó activo el 06/12 y el recorrido de login está verificado en producción. Las ediciones se probaron como Joel en transacciones revertidas. Falta que Joel lo conecte en ChatGPT; hoy la única cuenta de director es la suya (admin@). Detalle y pasos en [mcp-chatgpt.md](dashboard/mcp-chatgpt.md).
- Guía paso a paso para los deputies: **v1 hecha el 03/12** en Figma PC-WEBSITE, página «Manual» (6 páginas A4 en inglés: login, menú, mantenimiento, workbook y reporte mensual de QA). **v1.1 el 05/12: 10 páginas**, con 4 nuevas: aprobar reportes, incidentes y riesgos, cuenta y contraseña («Change password» en el menú del usuario, commit `e7c7482`, **publicado el 05/12** junto con la lista de usuarios agrupada en Settings), y ayuda con el asistente de NotebookLM. Hay que actualizar la parte de QA cuando Joel y Renee definan las preguntas. Para NotebookLM hay además una base de conocimiento para managers, [pearl-dashboard-knowledge-base.md](dashboard/pearl-dashboard-knowledge-base.md) (03/12, en inglés, sin datos personales); se sube junto con la guía.

**Pearl:**

- Joel manda las job descriptions y el formulario de solicitud para Careers.
- Joel y Renee definen las preguntas del reporte mensual de QA.

## Frentes activos

### 1. Web pública

- **Dónde:** código en [website/](../../website/), diseño en Figma [PC-WEBSITE](https://www.figma.com/design/KAz0D8bxyarlUePJzWNZ2U/PC-WEBSITE), publicada en https://pearlconnexions.vercel.app/
- **Estado:** el 19/11 se alineó con Figma. Tiene las páginas de casas, FAQs, feedback, careers, About, Who we are y Contact. **El 27/11 Joel la aprobó para salir en vivo** una vez hechos los cambios de privacidad, que quedaron hechos ese mismo día:
  - Casas sin fotos de frente ni puerta. La web puede nombrar calle y zona, nunca el número, el código postal ni la dirección completa (aclarado por Enzo el 27/11). En el dashboard, "Street and area" es interno (ej. "Milne Park, New Addington") y la dirección completa va en su columna. URLs por nombre (`/homes/sapphire`…), con redirect desde las viejas.
  - Handbooks: «Handbooks are available on request», sin descargas.
  - Hematite House (Supported Accommodation, 16–17, Ofsted) es la sexta casa, con fotos de stock hasta tener las reales.
  - Children's Home: «Coming soon», sin CTAs. Feedback y complaints van a `hr@`.
  - Careers (27/11): los roles se muestran en una tabla (Role, Hours, Salary, Closes, Apply); la job description es un PDF; **la solicitud es online** en `/careers/apply?role=…`, con CV opcional. Cada solicitud entra como candidato «Applied» en HR › Recruitment, con el detalle y el CV (bucket privado `job-applications`). Vacantes en texto verde, sin pills (regla en AGENTS.md).
  - Las casas, vacantes y roles de Careers se leen del dashboard (`lib/site-data.ts`); si no hay conexión, usa los datos de `lib/homes.ts`. Las variables de Supabase ya están cargadas en pc-website (Production, 28/11); `NEXT_PUBLIC_HOUSE_GUIDES_URL` quedó sin uso.
- **Acordado el 27/11:**
  - Las fotos de stock sirven; las fotos del personal necesitan consentimiento.
  - Barrio, género y edad en las páginas de casas alcanzan.
  - Supported Accommodation: Hematite, Victoria Road, 16 a 17 años, confirmado.
  - Ruteo de contacto: placements → operations, general → admin, HR → HR, finance → finance (cubre también a Ruben). El formulario de contacto y Make a Referral quedan como están.
- **Reglas de diseño:** [brandbook](../1-marca/brandbook-pearl-connexions-website.md) y la sección de la web en [AGENTS.md](../../AGENTS.md) (60/30/10, fotos, íconos, footer).
- **Pendiente de Pearl:**
  - Datos legales para Privacy y Accessibility ([detalle](web/website-legal-pages-pendientes.md)).
  - Job descriptions y formulario de solicitud para Careers.
  - Hematite House: fotos reales y datos de transporte y servicios cercanos. La zona (Mitcham, Merton) sale del código postal CR4 cargado en la base; confirmarla con Joel.
  - Permiso para mostrar los sellos de GOV.UK y NHS: se habló el 27/11 y quedó sin resolver.
  - Licencia de los Doodle Icons.
- **Material de trabajo:** [web/](web/). [Final Summary Web](web/Final%20Summary%20Web.md) es del 06/11: sirve de base editorial, pero parte de lo que lista como diferencia ya se resolvió.

### 2. Dashboard / portal interno

- **Dónde:** código en [dashboard/](../../dashboard/) (Vite + Supabase), publicado en https://dashboardpc.vercel.app. El acceso a la base y el flujo de migraciones están en la memoria de Claude (`pearl-db-access`).
- **Módulos:**
  - **Leadership Workbooks:** Action Register, Monthly Review, Completed Actions, sign-off, calendario, tareas recurrentes mensuales y adjuntos.
  - **QA:** overview e indicadores medidos, seguimiento e incidentes.
  - **HR**, **Finanzas** y **Mantenimiento** (reparaciones, controles y certificados).
  - **Finanzas** (plan por fases acordado con Joel el 26/11: sensible, solo Joel y Ruben):
    - **Fase 0 (hecha, 26/11):** acceso decidido por la base (`private.can_use_finance()`); solo el director da Finance; auditoría de todo cambio, visible solo para el director.
    - **Fase 1 (hecha, 26/11):** invoices a councils con el formato de Joel (ejemplo PCJAP1126). Councils, colocaciones con líneas estándar, borradores del mes en lote, Draft → Approved → Sent, número PC + iniciales + MMYY, total calculado de las líneas, PDF, .zip y envío en lote (el envío espera el dominio de Resend).
    - **Fase 2 (hecha con carga manual, 27/11):** Finance overview por mes y por casa (facturado, costos, nómina, margen indicativo, presupuesto y alertas); en Expenses, "Monthly costs" por casa; en Payroll, checklist por persona (invoice, timesheet, pago y reparto por casa, sin datos bancarios). Botón para copiar costos fijos y staff del mes anterior. Cargada con datos ficticios de septiembre a noviembre. Falta preguntarle a Joel si cargan a mano o si suben el Excel; la importación usaría las mismas tablas.
    - **Fase 3 (a definir):** informes y automatizaciones.
    - Plan completo: `~/.claude/plans/esto-lo-habl-con-iridescent-barto-…md`. Gastos con adjuntos y envío al controlador siguen como estaban.
  - **Settings:** permisos por manager y links compartidos.
  - **MCP para ChatGPT** (`/mcp`, 06/12): acceso del director desde su ChatGPT; lectura de todo y ediciones puntuales ([detalle](dashboard/mcp-chatgpt.md)).
  - **Messages** (`/messages` y `/messages/feedback`, 28/11): bandejas de Enquiries y de Feedback and complaints con los mensajes de la web. Cada una tiene su permiso (`messages.enquiries`, `messages.feedback`); el director ve las dos y es el único que borra. Estados New / In progress / Closed y notas internas. La auditoría guarda quién y qué estado, sin el contenido; las solicitudes de empleo pasan a la misma regla.
  - **Homes** (`/homes`, área propia desde el 27/11): reemplaza a Settings › Houses, Settings › Website homes y QA › Homes, que repetían la misma información. La tabla lista las casas; cada una tiene su página `/homes/:id` con las secciones a la izquierda (Details, Website page, What it offers, Photos, Vacancies) y la edición a la derecha. En Details el director edita los datos internos, la dirección completa y los managers asignados (desplegable). Enzo la aprobó el 28/11. Permisos del grupo Homes: `homes.register` (abrir el área), `settings.houses` (ver todas las casas) y `settings.website` (editar la página web). Migración `20261127190000_homes_area.sql`: las 4 personas que tenían QA › Homes pasaron a tener Homes.
  - **Vacancies** (HR, `/hr/vacancies`): roles de Careers con su job description en PDF. Las solicitudes llegan online a HR › Recruitment.
  - Migraciones del contenido web aplicadas el 27/11 (`20261127150000…`, `…150100`, `…150200`, `…170000`).
- **Último cambio (26/11):** tareas recurrentes mensuales con deadline propio, sign-off obligatorio y paso a Overdue. También adjuntos privados, envío de gastos con un cron de los lunes, badges CQC/Ofsted en casas y organigrama por servicio.
- **Bloqueos conocidos:**
  - El envío de mails necesita un dominio de envío de Pearl en Resend y `CRON_SECRET`. Pearl todavía no tiene dominio de envío.
  - Los logins de las casas (onyx@, sapphire@, emerald@, ruby@, garnet@, hematite@) se crean con `dashboard/scripts/provision-house-managers.mjs`. Joel los pasó el 13/11 ([lista](../3-documentos-pearl/organizacion/usuarios-casas-2026-11-13.md)). Uno de los mails dice "pearlconmexions" y probablemente es un error de tipeo.
- **Prueba de QA (decidido el 27/11):**
  - El workbook está completo y probado. El QA Dashboard todavía tiene datos de prueba: se prueba en diciembre y se usa en serio desde enero.
  - Se arranca con **un único reporte mensual** (ocupación, personas y apoyo, seguridad y edificio) que completan los deputies antes de un deadline. Se ajusta después si hace falta, aunque las tareas reales tengan otras frecuencias (logs diarios, reportes semanales, controles de H&S 2 o 3 veces por semana).
  - **Aprueba Zulaikha**, no Renee. Renee solo revisa lo que se marca.
  - Casas de prueba: se habló de comparar una con mucho movimiento y una tranquila, entre Sapphire, Onyx, Hematite y Garnet. No se eligió.
  - Las tareas recurrentes (por ejemplo, el rota mensual) se vinculan al QA Dashboard para que los sign-offs se registren ahí. La sección de recurrencias se queda en QA por ahora. Las tareas de finanzas que no aplican en el workbook de Renee se firman.
  - Los deputies tienen acceso completo al principio y después se recorta.
- **Mantenimiento (pedido el 27/11):** cada casa registra los problemas cuando aparecen, con fotos antes y después como evidencia para inspección. Categorías: house, plumbing, furniture, building, electrical y Other con descripción. Cada trabajo tiene número de referencia. Flujo: el trabajo nuevo manda mail a admin (o «ACOM Global», a confirmar qué es), admin lo acepta, lo asigna al equipo de mantenimiento y lo firma al cerrar. Se pidió una opción de escalamiento para trabajos trabados, que todavía no existe.
- **Criterios de QA vigentes:** [Final Summary QA](dashboard/Final%20Summary%20QA.md), del 04/11. Distingue entre lo pedido, lo propuesto y lo decidido. Faltan las KPI definitivas de los managers: la encuesta tiene solo dos respuestas (Ruben Purmah y Renee Minott).

## Hacia dónde vamos

La visión que Joel planteó el 20/07 y que sigue guiando el trabajo es un **sistema operativo integrado** para Pearl:

1. QA y gobernanza con dashboards en vivo (HR, Finanzas, Operaciones, Mantenimiento, resultados de usuarios). *En curso.*
2. Monitoreo automático de compliance: formación, supervisiones, auditorías, incidentes y key work. *Parcial:* vencimientos y overdue.
3. BI financiero: ocupación, rentabilidad por plaza, gasto de agencia, variación de nómina y caja. *En curso:* Joel mandó muestras reales el 20/11 ([finanzas](../3-documentos-pearl/finanzas/2026-11-20-muestras-joel/), fuera de Git). Fases 0 y 1 hechas el 26/11 (acceso e invoices a councils).
4. Dashboards ejecutivos de toda la organización. *Pendiente.*
5. Asistente de IA interno con las políticas de Pearl. *Empezado:* el 06/12 se hizo el MCP del dashboard para el ChatGPT de Joel ([detalle](dashboard/mcp-chatgpt.md)). Las políticas todavía no están cargadas.
6. Automatización de referrals, recruitment, onboarding, complaints, safeguarding y reporting. *No empezado.*

**Acuerdo comercial (aclarado por Enzo el 06/12):** Enzo trabaja **por proyecto, no por horas**. El dashboard + web + workbook se cotizó en **EUR 1000** en total; aparte, Joel ya había pagado **USD 320** por el Excel inicial. Pagos del proyecto: 200 (octubre) y 400, así que, si fueron en euros, quedan **EUR 400** de saldo. **Ojo, hay una ambigüedad:** Joel aceptó de palabra el partnership de 200 por semana de julio ([detalle](../4-historial/HISTORIAL.md#reunion-2026-08-07)) y puede que nunca haya registrado la cotización de EUR 1000. Enzo no lo considera vigente. Conviene dejar el acuerdo por escrito antes de la próxima factura: saldo del proyecto y, desde enero, cuota mensual fija por soporte. El MCP para ChatGPT **no se cotiza aparte**: entra en el proyecto, y Enzo ya se lo había dicho a Joel por llamada (aclarado el 06/12). Joel tarda en pagar, pero paga.

## Personas

| Persona | Rol | Contacto / workbook |
| --- | --- | --- |
| Joel Samuel | Director / Operations Manager. Decide. | admin@ y operations@pearlconnexions.com |
| T. Renee Minott | Placement co-ordinator, business development, Supported Living | placementco@pearlconnexions.com. Revisa la web. En QA solo revisa lo marcado; no aprueba reportes. |
| Mike Wright | Registered Manager, Children's Home | Fue el primer workbook (piloto, agosto) |
| Simmone Reid | HR Manager | Workbook de HR |
| Zulaikha Halim | Registered Manager, Supported Living. Los house leads le reportan (27/11). | Workbook. Aprueba los reportes mensuales de QA de los deputies. |
| Ruben Purmah | Finanzas (payroll, reembolsos, gastos) | Workbook. Respondió la encuesta. |
| Richard Ayodele | Supported Accommodation (workbook desde el 17/09) | Ya no figura en el dashboard (05/12). Hoy Supported Accommodation = Hematite, con Caiden Forde. |
| Joseph Maye | Mantenimiento (nombrado en Final Summary QA y en la cadena de mando de agosto) | No está cargado en el dashboard ni en el organigrama. Confirmar con Joel si sigue y con qué mail. |

Organigrama de referencia (de mayo, puede estar desactualizado): [business-structure.png](../3-documentos-pearl/organizacion/business-structure.png).

## Casas (nombres actuales)

Desde el 16/11 las casas usan nombres de gemas. Sapphire (Crimsworth Road), Garnet (Coulsdon), Ruby (Heathfields), Emerald (Milne Park) y Onyx (Friday Road) son Supported Living. Hematite (Victoria Road, 16 a 17 años) es Supported Accommodation. En la web nunca va la dirección completa: solo el nombre de la casa y la zona (27/11). Los handbooks y las fotos están en [3-documentos-pearl/casas](../3-documentos-pearl/casas/) y no se publican.

## Cómo trabajamos con Joel

- Canal principal: mail a admin@pearlconnexions.com. Las reuniones son por Teams o Google Meet, normalmente los viernes cerca del mediodía de Londres.
- Enzo agenda y factura desde su portal de clientes (portal@enzothome.com). Las tareas internas están en Planifier, en Joel Samuel > Dashboard + web.
- Tono con Joel: cercano y de colega, no corporativo. Mails de 4 o 5 líneas que digan qué se hizo y qué se necesita, y cierren con un pedido suave («Let me know what you think», «Happy to jump on a quick call»). Las listas largas o tablas van en un adjunto, no en el cuerpo ([guía completa](../4-historial/HISTORIAL.md#estilo-comunicacion-joel)).
