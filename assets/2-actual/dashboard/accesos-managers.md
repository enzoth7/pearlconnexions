# Accesos de los managers · plan para activar

Preparado el 05/12/2026. Es una propuesta: confirmar con Joel antes de dar Finance, Settings o permisos de borrado. No guardar acá contraseñas.

## Cómo se activa (Settings › Users & permissions)

Hay que entrar como director (cuenta de Joel / admin@).

1. Elegir a la persona en la lista. Si figura **«No login yet»**, todavía no puede entrar.
2. En **Activate login**: completar **Login email**, **New password** y **Confirm password**, y guardar. Pasa a **«Login active»**.
3. Revisar **Reports to**: es el manager del que depende (sirve para el organigrama y para «Reassign actions»).
4. En **Permissions** › **Visible tabs & sections**: marcar las áreas y, dentro de cada una, las secciones. Si se marca un área sin secciones, la persona no ve nada de esa área.
5. En **Workbook actions**: Add, Edit, Reassign, Add support managers, Sign off y Delete.
6. En **Quality and Governance Home Access**: las casas que ve en QA.
7. Para el maintenance lead: con Maintenance › Issues marcado, tildar **Manage maintenance across all homes**.

**Contraseña:** una temporal distinta para cada uno, que se le pasa por un canal privado (WhatsApp o llamada; nunca en el mismo mail que el usuario). Si después la quiere cambiar, usa «Forgot password?» en la pantalla de login.

**Ojo:** los logins de las casas creados con el script viejo (onyx@, sapphire@, emerald@, ruby@, garnet@, hematite@) tienen todos la misma contraseña inicial y es débil. Cambiarla en cada una con **Change password**.

## Propuesta por persona

Al principio, acceso completo a sus áreas (acordado el 27/11) y después se recorta.

| Persona | Áreas y secciones | Workbook actions | Casas en QA | Notas |
| --- | --- | --- | --- | --- |
| Zulaikha Halim | Workbook (todo), Quality & Governance (todo, incluida **Reviews**), Maintenance (Overview, Issues, Historical, Checks), Homes (Homes + See every house), Team, Links | Add, Edit, Reassign, Add support managers, Sign off | Las 5 de Supported Living | Aprueba los reportes mensuales. |
| T. Renee Minott | Workbook, Quality & Governance (Overview, Reports, Reviews), Homes (Homes, See every house, Edit website pages), Messages › Enquiries, Team, Links | Add, Edit, Add support managers, Sign off | Todas | Revisa lo marcado en QA y la web; los placements entran por Enquiries. |
| Simmone Reid | Workbook, HR (todo, incluidas Recruitment y Vacancies), Messages › Feedback and complaints, Team, Links | Add, Edit, Add support managers, Sign off | Ninguna | Las quejas y el feedback van a HR. Si va a crear usuarios: «Add and manage employees» y «Manage employee logins». |
| Ruben Purmah | Workbook, Finance (lo da solo el director), Team, Links | Add, Edit, Add support managers, Sign off | Ninguna | Finance ya lo tiene. |
| Mike Wright | Workbook, Team, Links | Add, Edit, Add support managers, Sign off | Ninguna (Children's Home todavía no abrió) | — |
| Joseph Maye (mantenimiento) | Maintenance (todo) + **Manage maintenance across all homes**, Homes (Homes, See every house), Team | — | — | Confirmar con Joel que es el maintenance lead. |
| House managers (Chris Frimpong, Caiden Forde, Joba Adigun, Naa Mills, Cham Joof) | Quality & Governance (Reports, Incidents, Follow-up, Risk assessments), Maintenance (Overview, Issues, Historical), Homes (solo su casa), Links | Si tienen workbook: Add, Edit, Sign off | Solo su casa | Emerald figura sin manager («TBH»). |
| Deputies | Igual que el house manager de su casa | — | Solo su casa | Faltan nombres y mails: pedírselos a Joel. |
| Richard Ayodele | **No activar** | — | — | Pendiente «quitar» (nota del 27/11). |

Solo para Joel: Settings › Activity log, Delete actions, borrar mensajes y dar Finance.

## Aplicado el 05/12

Enzo corrió `dashboard/scripts/activate-managers.mjs --apply`: **10 de 10 OK**. Todos ya tenían login, así que no se tocaron contraseñas; solo se sumaron accesos.

- Listos: Zulaikha (QA en Garnet, Ruby, Sapphire, Onyx y Emerald), Renee (QA en las 6 casas), Simmone, Ruben (con Finance), Mike y los house managers de Hematite, Sapphire, Garnet, Onyx y Ruby (cada uno con su casa).
- Hematite no quedó entre las casas de Zulaikha, y está bien así: es Supported Accommodation (Caiden Forde), no Supported Living.
- Richard Ayodele ya no figura en la lista de managers del dashboard. Ese pendiente está cerrado.
- Sin tocar, a mano o con Joel:
  - Shabana Haroon (officeco@): no está en la propuesta.
  - Emerald / «TBH»: no tiene manager.
  - «Test User» (test@mail.com): borrar.
  - Joseph Maye: no figura como manager. Hay que darlo de alta con su mail antes de darle Maintenance.
  - Deputies: faltan nombres y mails.

## Después de activar

- Mandar a cada uno su usuario, la contraseña temporal por otro canal y la guía para deputies.
- Pedirle a cada uno que entre una vez y confirme que ve lo que necesita.
