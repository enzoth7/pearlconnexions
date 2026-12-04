# Pearl Connexions Dashboard: knowledge base for managers and deputies

Version 1 · 3 December 2026

This document explains how the Pearl Connexions dashboard works: what each area is for, who can do what, what the statuses mean and what to do in common situations. It is written to be loaded into NotebookLM together with the illustrated "Dashboard guide for deputies", so staff can ask questions in plain English.

It contains no personal data about young people, staff bank details, passwords or full house addresses. Never add them to this notebook.

---

## 1. What the dashboard is

The dashboard is Pearl Connexions' private internal website. It brings together in one place:

- **Workbook**: each manager's actions, recurring monthly tasks, deadlines and sign-offs.
- **Quality & Governance (QA)**: monthly QA reports, incidents, risk assessments, audits and follow-up.
- **Maintenance**: repairs reported by each home, with photos, target dates and escalation.
- **Homes**: the register of homes and what the public website shows about each one.
- **HR**: employees, coverage, recruitment and job vacancies.
- **Messages**: enquiries, feedback and complaints sent through the public website.
- **Finance**: invoices, expenses and payroll. Restricted to the director and the people he names.
- **Team**: the organisation chart.
- **Links**: quick links to shared documents.
- **Settings**: users, permissions and the activity log.

Address: **https://dashboardpc.vercel.app**. It works in any up-to-date browser on a computer, tablet or phone. Nothing needs installing.

Each person only sees the areas they have been given access to. Two people can therefore see different menus.

## 2. People and roles

| Person | Role in the dashboard |
| --- | --- |
| Joel Samuel | Director. Sees everything, gives and removes access, and is the only person who can delete actions and website messages. |
| Zulaikha Halim | Registered Manager, Supported Living. House leads report to her. Approves the monthly QA reports. |
| T. Renee Minott | Placement co-ordinator. Reviews items that are flagged in QA reports. She does not approve reports. |
| Simmone Reid | HR Manager. Owns the HR workbook. |
| Ruben Purmah | Finance (payroll, reimbursements and expenses). One of the people with Finance access. |
| Mike Wright | Registered Manager, Children's Home. Owns a workbook. |
| House leads and deputies | Report maintenance issues, complete the monthly QA report for their home and keep their workbook actions up to date. |

If you are unsure who to ask: **access, permissions and anything not working → Joel** (admin@pearlconnexions.com).

## 3. The homes

| Home | Service | Regulator |
| --- | --- | --- |
| Sapphire House | Supported Living | CQC |
| Garnet House | Supported Living | CQC |
| Ruby House | Supported Living | CQC |
| Emerald House | Supported Living | CQC |
| Onyx House | Supported Living | CQC |
| Hematite House | Supported Accommodation, ages 16 to 17 | Ofsted |
| Children's Home | Coming soon | Ofsted |

Homes are called by their gem names. The public website names a home and its area only, never the house number, postcode or full address, and never shows photos of a front door.

## 4. Signing in

1. Go to https://dashboardpc.vercel.app.
2. Enter the **Email address** and **Password** Pearl set up for you and choose **Sign in**.
3. You land on the first area you have access to.

**Forgot your password?** Choose **Forgot password?** on the sign-in page. You receive an email with a link to set a new one.

**I signed in but see "access pending" or an almost empty menu.** Your account exists but no areas have been switched on yet. Ask Joel.

**Good practice.** Do not share your password. Everything you save is recorded under your name in the activity log. Sign out on shared computers.

## 5. Access and permissions

- Access is given **person by person** in **Settings › Users & permissions**. Joel, as director, decides who sees each area and section.
- Turning on an area (for example Maintenance) is not enough on its own: each section inside it (Overview, Issues, Checks, Historical) is switched on separately.
- **Finance** can only be given by the director. Managers cannot give or remove Finance access. Today Joel and Ruben have it.
- **Activity log** is only visible to the people it is explicitly given to.
- During the December QA trial, deputies start with full access to their areas. Access is narrowed afterwards.

### Workbook permissions

These are switched on per person:

| Permission | What it allows |
| --- | --- |
| Add actions | Create new actions. If you can add but not reassign, a new action is yours by default. |
| Edit actions | Change the details of existing actions. |
| Reassign actions | Change the lead manager, within your own team. |
| Add support managers | Name colleagues as support managers on an action. Off by default; the director gives it. |
| Sign off actions | Sign off completed actions. |
| Delete actions | Delete actions. In practice only the director. |

## 6. Workbook

The workbook replaced the original Excel "Leadership Workbooks". Each manager has one.

### Sections

- **Overview**: summary of your actions and what is due.
- **Calendar**: actions and recurring tasks by date.
- **Action register**: the live list of actions. This is where you work day to day.
- **Action review**: the monthly review entries for each action.
- **Completed actions**: the archive of finished actions.

### What an action contains

Reference, workstream, the required outcome, lead manager, optional support managers, priority (High, Medium, Low), deadline and, when agreed, an extended deadline. An action is either a **one-off action** or a **monthly recurring task**.

### Recurring monthly tasks

- Created once, they appear on their own every month in the calendar and the action register. Nobody has to add them again.
- Each month's occurrence has its **own deadline** (for example the 25th of every month).
- A recurring task only counts as **Completed** once it is **completed and signed off** by the owner of the workbook before the deadline.
- If the deadline passes without both, it turns **Overdue** automatically, even if it was marked as completed.
- Previous months are kept, so the history shows which tasks were late and how often.
- Recurring tasks feed the QA area (**Quality & Governance › Recurrences**), so completed, pending and overdue tasks are visible across the management team.

Examples: monthly review of care plans and risk assessments, HR compliance checks, the monthly rota.

### Action statuses

| Status | Meaning |
| --- | --- |
| Not Started | Nothing done yet. |
| In Progress | Work is under way. |
| At Risk | Likely to miss its deadline or outcome. |
| Extended | The deadline was extended. |
| Awaiting sign-off | A recurring task marked as completed that still needs sign-off. |
| Overdue | The deadline passed and the action is not finished (for recurring tasks: not completed and signed off). |
| Completed | Finished. One-off actions complete when they have a completion date; recurring tasks need sign-off too. |

### How to

- **Find an action**: Action register › **Search actions**, or open a column header to filter.
- **Create an action**: **Create action** (needs the Add actions permission).
- **Finish an action**: open it, record what was done and choose **Complete and sign off**.
- **Attach a file**: open the action and add the attachment. Attachments are private to the dashboard.

## 7. Quality & Governance (QA)

### Sections

- **Overview**: indicators across the homes.
- **Reports**: the monthly QA report for each home.
- **Audits**: audit compliance.
- **Incidents**: incident records, with the incident report file attached.
- **Follow-up**: follow-up actions coming from incidents and other records.
- **Recurrences**: recurring workbook tasks and their sign-offs across managers.
- **Risk assessments**: individual risk assessments with risk levels and review dates.
- **Reviews**: where submitted monthly reports are reviewed and approved.

### The monthly QA report

- **One report per home per month.** It covers capacity and occupancy, people and support (incidents and risks), and safety and the building (audits, maintenance and overdue actions).
- Deputies complete it before the monthly deadline. The real tasks behind it happen more often (daily logs, weekly reports, health and safety checks two or three times a week); the report brings them together once a month.
- Steps: **Quality & Governance › Reports** › open this month's report › fill in each section › **Save draft** at any time › **Submit report** before the deadline.
- Report statuses: **Draft** (being filled in), **Submitted** (waiting for review), **Approved**.
- **Zulaikha approves** the reports in **Quality & Governance › Reviews**. **Renee** only reviews what is flagged.
- If something needs changing, the reviewer chooses **Reopen with reason**. The deputy can then edit the report again and sees the reason at the top of it.
- **Trial:** December 2026 is a trial month. The questions may change after the first reports. The reports are used in earnest from January 2027.

### Incidents

- Categories: Missing / absence, Assault, Property damage, Self-harm, Overdose, Verbal abuse, Medication, Fall / injury, Other.
- Statuses: **Follow up**, **Monitoring**, **Closed**.
- Save the incident (as a draft or registered) before attaching the incident report file.
- Each young person is held under an internal code in the dashboard. Record only the personal details the record needs.

### Risk assessments

- Categories: Self-harm, Missing / absence, Violence, Exploitation / abuse, Medication, Health / wellbeing, Independence / self-care, Other.
- Risk levels: Low, Moderate, High, Extremely high.
- Statuses: **Open**, **Closed**. The review date cannot be earlier than the assessment date.

## 8. Maintenance

Every home logs problems as soon as they appear. The records and their photos are evidence for inspections.

### Sections

- **Overview**: open, overdue, escalated, high or urgent issues, and issues completed this month.
- **Issues**: the live list of repairs.
- **Checks**: safety checks and certificates (gas, electrical installation (EICR), portable appliance testing (PAT) and similar).
- **Historical**: completed issues.

### Reporting an issue

1. **Maintenance › Issues › Add issue**.
2. Fill in: home, issue title, category, location, priority and description.
3. Add **before photos**.
4. Choose **Register issue**. **Save draft** keeps it without sending it.
5. The issue gets a **reference number** and admin is notified.
6. When the work is done, add **after photos** and record the completion date and resolution.

Categories: Doors / windows, Electrical, Heating / plumbing, Furniture, Building / decoration, Garden, Pest control, Other.

### Priority and target dates

| Priority | Target |
| --- | --- |
| Urgent | Same day |
| High | 3 days |
| Moderate | 7 days |
| Low | 30 days |

**Urgent** means immediate danger to life: make everyone safe and call for help first, then log it. The target date is suggested automatically from the date reported and the priority.

### Statuses

**Reported** → **In progress** → **Awaiting external** (waiting for a contractor or supplier) → **Completed**.

### Escalation

If a repair is stuck, open the issue and choose **Escalate issue**. It shows as **Escalated** in the list and on the overview, and admin is notified. The maintenance lead or the director resolves the escalation.

### Who manages issues

Anyone with Maintenance access can report issues and add photos. Only the **maintenance lead or the director** can change the status, manage an issue or remove other people's photos.

## 9. Homes

- **Homes** lists every home. Each home has its own page with sections for **Details**, **Website page**, **What it offers**, **Photos** and **Vacancies**.
- **Details** holds the internal information: street and area, full address, service, beds and the managers assigned to the home. This is internal and never published.
- **Website page** controls what the public website shows for that home. Changes appear on the website within a few minutes.
- **Vacancies** set the "1 vacancy" text shown on the website next to the home's name.
- Permissions: **Homes** (open the area), **See every house** (see all homes, not only your own) and **Edit website pages**.

## 10. HR

- **Employees**: staff records.
- **Coverage**: staffing coverage across homes.
- **Recruitment**: candidates. Applications sent from the website's Careers page arrive here as **Applied**, with the details and the CV if one was attached.
- **Vacancies**: the roles shown on the website's Careers page (role, hours, salary, closing date) with the job description as a PDF. Applying is done online on the website.

## 11. Messages

Messages sent through the public website are stored here:

- **Enquiries**: the contact and referral forms.
- **Feedback and complaints**: the feedback form.

Each inbox has its own permission because complaints can be sensitive. Statuses are **New**, **In progress** and **Closed**, and staff can add internal notes. Only the director can delete a message. The activity log records who changed what, but not the content of the message.

## 12. Finance

Finance is only visible to the director and the people he names (today Joel and Ruben). It holds council invoices, expenses with attachments, payroll checklists and a monthly picture by home. Staff bank details are never stored in the dashboard. Young people on invoices are identified by initials and a reference number only. Every Finance change is recorded and only the director can see that record.

## 13. Team and Links

- **Team › Organisation chart**: the structure by service. Supported Living homes sit under Zulaikha as Registered Manager.
- **Links › Quick links**: shared documents and useful links.

## 14. Email notifications

The dashboard is ready to send emails (new maintenance issues and escalations to admin, invoices, expenses to the controller). **They are not being sent yet**, because Pearl's sending email address still has to be set up. Until then, check the dashboard itself, or tell the office by phone or email when something is urgent.

## 15. Frequently asked questions

**I can't see a section a colleague has.**
Access is per person. Ask Joel to switch it on in Settings › Users & permissions.

**I marked a recurring task as completed but it shows Overdue.**
Recurring tasks also need sign-off before the deadline. Completed without sign-off after the deadline counts as Overdue.

**Can I delete an action I created by mistake?**
No, only the director deletes actions. Ask Joel.

**How do I change who leads an action?**
With the Reassign actions permission you can change the lead manager within your own team. Otherwise ask your manager or Joel.

**Can I add a colleague to help on an action?**
Yes, if you have the Add support managers permission. Name them as a support manager on the action.

**The repair has been waiting for weeks. What do I do?**
Open the issue and choose Escalate issue.

**I saved an issue as a draft. Has anyone been told?**
No. A draft is not sent. Choose Register issue when it is ready.

**When is the monthly QA report due?**
Before the deadline shown on the report for that month. During the December trial, ask Zulaikha if you are unsure.

**Who approves my monthly report?**
Zulaikha. Renee only reviews flagged items.

**My report was reopened. What now?**
Open it from Quality & Governance › Reports, read the reason at the top, make the changes and submit it again.

**Can I use the dashboard on my phone?**
Yes, in the phone's browser. You can add it to the home screen.

**Someone sent a complaint through the website. Where is it?**
Messages › Feedback and complaints, if you have access to that inbox.

**A job applicant says they applied online. Where do I find them?**
HR › Recruitment, with the status Applied.

## 16. Glossary

| Term | Meaning |
| --- | --- |
| Action | A piece of work in a manager's workbook with an owner and a deadline. |
| Recurring task | A monthly action that repeats on its own, each month with its own deadline. |
| Sign-off | The formal confirmation by the workbook owner that an action is done. |
| Lead manager | The person responsible for an action. |
| Support manager | A colleague helping on an action. |
| Extended deadline | A new deadline agreed for an action. |
| Monthly QA report | The single monthly report each home completes on occupancy, people and support, and safety and the building. |
| Escalation | Flagging a maintenance issue that is stuck so admin and the maintenance lead act on it. |
| Awaiting external | A repair waiting for a contractor or supplier. |
| CQC | Care Quality Commission, regulator for the Supported Living homes. |
| Ofsted | Regulator for Supported Accommodation and the Children's Home. |
| EICR | Electrical Installation Condition Report. |
| PAT | Portable appliance testing. |
| Deputy | A deputy house lead, who completes the monthly report and logs maintenance for a home. |
