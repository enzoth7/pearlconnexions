// Tools for the Pearl dashboard MCP connection (ChatGPT and other assistants).
// Every read and write goes through `ctx.db`, a Supabase client that acts as the
// signed-in person, so row level security, finance access and the activity log
// apply exactly as they do in the dashboard. `ctx.admin` is used only to read
// action references and the table catalogue, never to return data.
import { z } from "zod";

export const LONDON = "Europe/London";
export const todayInLondon = (now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: LONDON }).format(now);
export const addDays = (isoDate, days) => {
  const date = new Date(`${isoDate}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
};

export class ToolError extends Error {}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD.");
const MAX_TEXT = 80_000;

// Pearl's own bank details are never sent to an assistant, wherever they appear
// (finance settings, or the audit trail of a change to them).
export const WITHHELD_KEYS = new Set(["account_number", "sort_code"]);
export function withholdSensitive(value) {
  if (Array.isArray(value)) return value.map(withholdSensitive);
  if (!value || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).filter(([key]) => !WITHHELD_KEYS.has(key)).map(([key, item]) => [key, withholdSensitive(item)]));
}

export const TABLES = {
  actions: ["workbook", "Leadership Workbook actions. Effective status is calculated: use list_workbook_actions for Overdue, Awaiting sign-off and Completed."],
  action_participants: ["workbook", "Who owns or supports each action (manager_id, responsibility_type)."],
  action_updates: ["workbook", "Review entries on actions: comments, barriers, outcome, director's comments, next review date."],
  action_signoffs: ["workbook", "Sign-off of an action (one per action)."],
  workstreams: ["workbook", "Workbook workstreams that group actions."],
  managers: ["people", "Managers and staff with a dashboard role, their reporting line and workbook permissions."],
  profiles: ["people", "Dashboard logins: display name, role (director, manager, pending) and linked manager."],
  workspace_access: ["people", "Which areas and sections each login can open."],
  workspace_section_catalog: ["people", "Catalogue of dashboard sections."],
  sign_in_events: ["people", "When each login signed in."],
  qa_homes: ["homes", "Homes (Sapphire, Garnet, Ruby, Emerald, Onyx, Hematite…): provision, beds, address, neighbourhood."],
  website_homes: ["homes", "Public website page of each home, including placement vacancies."],
  website_home_photos: ["homes", "Photos on the public home pages."],
  public_website_homes: ["homes", "What the public website shows for each home."],
  qa_periods: ["qa", "Monthly QA report periods, with opening and due dates."],
  qa_submissions: ["qa", "Monthly QA report of each home: status (draft, submitted, approved, reopened), late flag, approval."],
  qa_report_forms: ["qa", "Answers of each monthly QA report (body)."],
  qa_report_revisions: ["qa", "Earlier versions of monthly QA reports."],
  qa_questionnaires: ["qa", "Questions of the monthly QA report by version."],
  qa_metric_values: ["qa", "Measured QA indicators per report (expected and actual)."],
  qa_metric_definitions: ["qa", "Definitions of the QA indicators."],
  qa_metric_aliases: ["qa", "Alternative codes for QA indicators."],
  qa_records: ["qa", "Cases: kind = incidents, risks or maintenance. data holds the details (priority, category, owner, due_on, resolution…)."],
  qa_record_actions: ["qa", "Follow-up actions of a case."],
  qa_record_history: ["qa", "Status history of each case."],
  qa_record_people: ["qa", "People linked to a case (codes, not names)."],
  qa_risk_reviews: ["qa", "Reviews of risk cases."],
  qa_incident_details: ["qa", "Incidents recorded inside monthly QA reports."],
  qa_people: ["qa", "People supported in each home, recorded by code or alias."],
  qa_members: ["qa", "House lead and deputy logins for QA."],
  qa_member_homes: ["qa", "Which homes each QA member can report on."],
  qa_period_runs: ["qa", "Monthly QA period set-up runs."],
  maintenance_escalations: ["maintenance", "Escalations of stuck maintenance jobs and how they were resolved."],
  maintenance_notices: ["maintenance", "Emails sent about maintenance jobs."],
  maintenance_safety_checks: ["maintenance", "Safety checks and certificates per home: last completed and next due."],
  hr_employees: ["hr", "Staff register: role, home, contract, status and compliance expiry dates (DBS, right to work, training, supervision, probation)."],
  hr_coverage_shifts: ["hr", "Shift coverage: required, planned and present staff, agency, overtime and support hours."],
  hr_recruitment_candidates: ["hr", "Recruitment pipeline: stage, interview date, references and DBS status."],
  hr_job_applications: ["hr", "Online job applications from the website Careers page."],
  hr_job_roles: ["hr", "Job roles advertised on the website Careers page."],
  public_job_roles: ["hr", "Job roles the public website shows."],
  website_messages: ["messages", "Enquiries and feedback/complaints sent from the website (kind enquiry or feedback), with status and internal notes."],
  finance_invoices: ["finance", "Invoices to councils: number, customer, home, period, amount and received (GBP), status Draft/Approved/Sent."],
  finance_invoice_lines: ["finance", "Lines of each invoice."],
  finance_customers: ["finance", "Councils and other customers."],
  finance_placements: ["finance", "Placements invoiced to councils (young person by initials and USN only)."],
  finance_expenses: ["finance", "Business expenses and reimbursements."],
  finance_cost_lines: ["finance", "Monthly costs per home."],
  finance_payroll_periods: ["finance", "Monthly payroll summary."],
  finance_payroll_entries: ["finance", "Payroll checklist per person (no bank details)."],
  finance_settings: ["finance", "Company details used on invoices and the monthly expense budget. Bank details are withheld."],
  record_attachments: ["admin", "Files attached to records (metadata only)."],
  activity_log: ["admin", "Audit trail of every change: who, table, operation, before and after."],
  workspace_links: ["admin", "Dashboard and website links."],
  imports: ["admin", "Workbook spreadsheet imports."],
  qa_imports: ["admin", "QA spreadsheet imports."],
  qa_import_rows: ["admin", "Rows of QA spreadsheet imports."],
};

const COLUMN = /^[a-z_][a-z0-9_]*(?:->>?[a-z0-9_]+)*$/;
const SELECT = /^[A-Za-z0-9_*,:()!.\->\s]+$/;
export function checkSelect(select) {
  const value = (select || "*").trim();
  if (value.length > 600 || !SELECT.test(value)) throw new ToolError("The select list may only contain column names, *, commas, aliases (alias:column) and related tables (table(columns)).");
  if (/finance_settings\s*\(|account_number|sort_code/i.test(value)) throw new ToolError("Bank details are not available through this connection.");
  return value;
}
export function checkColumn(column) {
  if (!COLUMN.test(column)) throw new ToolError(`Invalid column: ${column}`);
  if (WITHHELD_KEYS.has(column.split("->")[0])) throw new ToolError("Bank details are not available through this connection.");
  return column;
}

function applyFilter(query, filter) {
  const column = checkColumn(filter.column);
  const { op, value } = filter;
  if (op === "in") {
    if (!Array.isArray(value)) throw new ToolError("Use a list of values with the in operator.");
    return query.in(column, value);
  }
  if (op === "is") {
    if (![null, true, false].includes(value)) throw new ToolError("Use null, true or false with the is operator.");
    return query.is(column, value);
  }
  if (op === "contains") return query.contains(column, Array.isArray(value) ? value : [value]);
  if (Array.isArray(value) || value === null) throw new ToolError(`Use a single value with the ${op} operator.`);
  return query[op](column, value);
}

/** Keeps a result small enough for the assistant, dropping rows from the end. */
export function fitRows(rows, limit = MAX_TEXT) {
  let kept = rows;
  while (kept.length > 1 && JSON.stringify(kept).length > limit) kept = kept.slice(0, Math.max(1, Math.floor(kept.length * 0.7)));
  return { rows: kept, truncated: kept.length < rows.length };
}

const text = (value) => ({ content: [{ type: "text", text: JSON.stringify(value) }] });
const failure = (message) => ({ isError: true, content: [{ type: "text", text: message }] });
const like = (value) => `%${String(value).trim().replace(/[\\%_]/g, "\\$&")}%`;
const exactLike = (value) => String(value).trim().replace(/[\\%_]/g, "\\$&");
const orTerm = (value) => String(value).replace(/[,()*%\\"'.:]/g, " ").trim().slice(0, 80);

async function rows(query, label) {
  const { data, error } = await query;
  if (error) throw new ToolError(`${label}: ${error.message}`);
  return data ?? [];
}

// ---------- Leadership Workbook ----------

const ACTION_SELECT = "*, workstream:workstreams(id,name), participants:action_participants(id,manager_id,responsibility_type,responsibility_text,manager:managers(id,name,role_title)), updates:action_updates(*), signoffs:action_signoffs(id,signed_off_at,signed_off_by_name)";

const signoffsOf = (action) => Array.isArray(action.signoffs) ? action.signoffs : action.signoffs ? [action.signoffs] : [];

/** Same rule as the dashboard (legacy/src/workbook/lib/utils.ts effectiveStatus). */
export function effectiveStatus(action, now = new Date()) {
  const deadline = action.extended_deadline || action.deadline;
  const pastDeadline = Boolean(deadline && new Date(`${deadline}T23:59:59Z`) < now);
  const signedOff = signoffsOf(action).length > 0;
  if (action.recurrence === "monthly") {
    if (action.completed_at && signedOff) return "Completed";
    if (pastDeadline) return "Overdue";
    if (action.completed_at) return "Awaiting sign-off";
    if (action.extended_deadline) return "Extended";
    return action.base_status;
  }
  if (action.completed_at) return "Completed";
  if (pastDeadline) return "Overdue";
  if (action.extended_deadline) return "Extended";
  return action.base_status;
}
export function isActionClosed(action) {
  if (action.recurrence === "monthly") return effectiveStatus(action) === "Completed";
  return Boolean(action.completed_at || signoffsOf(action).length);
}

export function nextActionReference(workstreamName, workstreamReferences, allReferences) {
  const prefixCounts = new Map();
  for (const reference of workstreamReferences) {
    const match = reference.toUpperCase().match(/^([A-Z]{2})\d{2}$/);
    if (match) prefixCounts.set(match[1], (prefixCounts.get(match[1]) ?? 0) + 1);
  }
  const existingPrefix = [...prefixCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0]?.[0];
  const words = workstreamName.replace(/[’']/g, "").toUpperCase().match(/[A-Z0-9]+/g)?.filter(word => !["AND", "THE", "OF"].includes(word)) ?? [];
  const fallbackPrefix = words.length >= 2 ? `${words[0][0]}${words[1][0]}` : (words[0] ?? "AC").slice(0, 2).padEnd(2, "X");
  const prefix = existingPrefix ?? fallbackPrefix;
  const used = allReferences.map(reference => reference.toUpperCase().match(new RegExp(`^${prefix}(\\d{2})$`))).filter(Boolean).map(match => Number(match[1]));
  const next = Math.max(0, ...used) + 1;
  if (next > 99) throw new ToolError(`No references are left for ${prefix}.`);
  return `${prefix}${String(next).padStart(2, "0")}`;
}

function summariseAction(action, origin, { withUpdates = false } = {}) {
  const participants = action.participants ?? [];
  const updates = [...(action.updates ?? [])].sort((a, b) => String(b.review_date).localeCompare(String(a.review_date)) || String(b.created_at).localeCompare(String(a.created_at)));
  const signoff = signoffsOf(action)[0];
  const summary = {
    id: action.id,
    reference: action.reference,
    title: action.title,
    workstream: action.workstream?.name ?? null,
    status: effectiveStatus(action),
    base_status: action.base_status,
    priority: action.priority,
    date_added: action.date_added,
    deadline: action.deadline,
    extended_deadline: action.extended_deadline,
    completed_at: action.completed_at,
    recurrence: action.recurrence ?? null,
    period_month: action.period_month ?? null,
    owners: participants.filter(p => p.responsibility_type !== "Support").map(p => p.manager?.name).filter(Boolean),
    support: participants.filter(p => p.responsibility_type === "Support").map(p => p.manager?.name).filter(Boolean),
    signed_off: signoff ? { by: signoff.signed_off_by_name, at: signoff.signed_off_at } : null,
    link: `${origin}/workbook/actions/${action.id}`,
  };
  if (withUpdates) return { ...summary, reviews: updates };
  const last = updates[0];
  return { ...summary, review_count: updates.length, last_review: last ? { review_date: last.review_date, comments: last.comments, next_review_at: last.next_review_at, directors_comments: last.directors_comments } : null };
}

async function loadActions(ctx) {
  // Creates any monthly occurrences that are due, as the dashboard does when it opens.
  await ctx.db.rpc("generate_recurring_actions").then(() => undefined, () => undefined);
  return rows(ctx.db.from("actions").select(ACTION_SELECT).order("reference"), "Workbook actions");
}

async function findAction(ctx, reference) {
  const query = ctx.db.from("actions").select(ACTION_SELECT);
  const { data, error } = UUID.test(reference) ? await query.eq("id", reference).maybeSingle() : await query.ilike("reference", exactLike(reference)).maybeSingle();
  if (error) throw new ToolError(error.message);
  if (!data) throw new ToolError(`No workbook action matches "${reference}". Use list_workbook_actions to find its reference.`);
  return data;
}

async function findOne(ctx, table, column, value, label, select = `id,${column}`) {
  const name = String(value || "").trim();
  if (!name) throw new ToolError(`Name the ${label}.`);
  if (UUID.test(name)) {
    const found = await rows(ctx.db.from(table).select(select).eq("id", name), label);
    if (found.length) return found[0];
  }
  const exact = await rows(ctx.db.from(table).select(select).ilike(column, exactLike(name)), label);
  if (exact.length === 1) return exact[0];
  const partial = exact.length ? exact : await rows(ctx.db.from(table).select(select).ilike(column, like(name)), label);
  if (partial.length === 1) return partial[0];
  if (!partial.length) throw new ToolError(`No ${label} matches "${name}".`);
  throw new ToolError(`More than one ${label} matches "${name}": ${partial.slice(0, 10).map(row => row[column]).join(", ")}. Be more specific.`);
}

// ---------- Cases (maintenance, incidents, risks) ----------

const CASE_LIST = "id,reference,kind,title,status,occurred_on,home_id,is_draft,created_at,updated_at,priority:data->>priority,category:data->>category,owner:data->>owner,due_on:data->>due_on,location:data->>location";
const caseLink = (origin, kind) => `${origin}${kind === "maintenance" ? "/maintenance" : `/qa/${kind}`}`;

async function findCase(ctx, reference, select = "*") {
  const query = ctx.db.from("qa_records").select(select);
  const { data, error } = UUID.test(reference) ? await query.eq("id", reference).maybeSingle() : await query.ilike("reference", exactLike(reference)).maybeSingle();
  if (error) throw new ToolError(error.message);
  if (!data) throw new ToolError(`No maintenance job, incident or risk matches "${reference}".`);
  return data;
}

/** Same checks the maintenance form makes before saving (legacy/src/lib/qa-capture.ts caseErrors). */
export function maintenanceProblems(record) {
  const d = record.data ?? {};
  const problems = [];
  const need = (key, label) => { if (!String(d[key] ?? "").trim()) problems.push(label); };
  need("location", "location");
  if (d.priority === "Urgent") need("critical_action", "the immediate action taken to keep people safe (critical_action)");
  if (["In progress", "Awaiting external"].includes(record.status)) { need("owner", "owner"); need("started_on", "start date (started_on)"); need("due_on", "due date (due_on)"); }
  if (d.started_on && d.started_on < record.occurred_on) problems.push("a start date on or after the report date");
  if (record.status === "Completed") {
    need("closed_on", "completion date (closed_on)"); need("resolution", "resolution");
    if (d.closed_on && d.closed_on < (d.started_on || record.occurred_on)) problems.push("a completion date on or after the start");
    if ((record.actions ?? []).some(action => action.status !== "Completed")) problems.push("all follow-up actions completed");
  }
  return problems;
}

// ---------- Overview ----------

const COMPLIANCE_DATES = {
  dbs_expires_on: "DBS",
  right_to_work_expires_on: "Right to work",
  first_aid_expires_on: "First aid",
  safeguarding_expires_on: "Safeguarding training",
  manual_handling_expires_on: "Manual handling",
  medication_competency_expires_on: "Medication competency",
  supervision_due_on: "Supervision",
  probation_due_on: "Probation review",
};

async function section(work) {
  try { return await work(); } catch (error) { return { unavailable: error instanceof Error ? error.message : "Could not load." }; }
}

async function overview(ctx, days) {
  const today = todayInLondon();
  const soon = addDays(today, days);
  const homes = await rows(ctx.db.from("qa_homes").select("id,name"), "Homes").catch(() => []);
  const homeName = (id) => homes.find(home => home.id === id)?.name ?? null;

  const [workbook, maintenance, cases, qaReports, messages, hr, safety, vacancies, finance] = await Promise.all([
    section(async () => {
      const live = (await loadActions(ctx)).filter(action => !isActionClosed(action));
      const byStatus = {};
      for (const action of live) { const status = effectiveStatus(action); byStatus[status] = (byStatus[status] ?? 0) + 1; }
      const brief = (action) => { const s = summariseAction(action, ctx.origin); return { reference: s.reference, title: s.title, owners: s.owners, deadline: s.extended_deadline || s.deadline, status: s.status }; };
      return {
        open_actions: live.length,
        by_status: byStatus,
        overdue: live.filter(action => effectiveStatus(action) === "Overdue").map(brief),
        due_soon: live.filter(action => { const due = action.extended_deadline || action.deadline; return due && due >= today && due <= soon && effectiveStatus(action) !== "Overdue"; }).map(brief),
      };
    }),
    section(async () => {
      const open = await rows(ctx.db.from("qa_records").select(`${CASE_LIST},escalations:maintenance_escalations(reason,escalated_at,resolved_at)`).eq("kind", "maintenance").eq("is_draft", false).neq("status", "Completed").order("occurred_on"), "Maintenance");
      const byStatus = {};
      for (const job of open) byStatus[job.status] = (byStatus[job.status] ?? 0) + 1;
      return {
        open_jobs: open.length,
        by_status: byStatus,
        jobs: open.map(job => ({ reference: job.reference, home: homeName(job.home_id), title: job.title, status: job.status, priority: job.priority, reported: job.occurred_on, due_on: job.due_on || null, owner: job.owner || null, escalated: (job.escalations ?? []).some(e => !e.resolved_at) })),
      };
    }),
    section(async () => {
      const open = await rows(ctx.db.from("qa_records").select(CASE_LIST).in("kind", ["incidents", "risks"]).eq("is_draft", false).not("status", "in", "(Closed,Completed)").order("occurred_on", { ascending: false }), "Incidents and risks");
      return open.map(item => ({ reference: item.reference, kind: item.kind, home: homeName(item.home_id), title: item.title, status: item.status, priority: item.priority, date: item.occurred_on, due_on: item.due_on || null }));
    }),
    section(async () => {
      const periods = await rows(ctx.db.from("qa_periods").select("id,label,month_start,due_at,data_class").order("month_start", { ascending: false }).limit(2), "QA periods");
      if (!periods.length) return [];
      const submissions = await rows(ctx.db.from("qa_submissions").select("period_id,home_id,status,is_late,submitted_at,approved_at").in("period_id", periods.map(p => p.id)), "QA reports");
      return periods.map(period => ({ period: period.label || period.month_start, due_at: period.due_at, data_class: period.data_class, reports: submissions.filter(s => s.period_id === period.id).map(s => ({ home: homeName(s.home_id), status: s.status, late: s.is_late, submitted_at: s.submitted_at, approved_at: s.approved_at })) }));
    }),
    section(async () => {
      const open = await rows(ctx.db.from("website_messages").select("id,kind,status,name,service,created_at").neq("status", "Closed").order("created_at", { ascending: false }), "Website messages");
      return { not_closed: open.length, new: open.filter(m => m.status === "New").map(m => ({ id: m.id, kind: m.kind, from: m.name || "(no name)", service: m.service, received: m.created_at })), in_progress: open.filter(m => m.status === "In progress").length };
    }),
    section(async () => {
      const employees = await rows(ctx.db.from("hr_employees").select(`id,name,role_title,home_id,employment_status,${Object.keys(COMPLIANCE_DATES).join(",")}`).is("removed_at", null), "Staff register");
      const due = [];
      for (const employee of employees) for (const [field, label] of Object.entries(COMPLIANCE_DATES)) {
        const date = employee[field];
        if (date && date <= soon) due.push({ employee: employee.name, home: homeName(employee.home_id), item: label, date, overdue: date < today });
      }
      due.sort((a, b) => a.date.localeCompare(b.date));
      const candidates = await rows(ctx.db.from("hr_recruitment_candidates").select("stage").not("stage", "in", "(Hired,Withdrawn)"), "Recruitment").catch(() => []);
      const pipeline = {};
      for (const c of candidates) pipeline[c.stage] = (pipeline[c.stage] ?? 0) + 1;
      return { staff: employees.length, compliance_due: due, recruitment_pipeline: pipeline };
    }),
    section(async () => {
      const checks = await rows(ctx.db.from("maintenance_safety_checks").select("home_id,check_type,item_label,next_due_on,last_completed_on").lte("next_due_on", soon).order("next_due_on"), "Safety checks");
      return checks.map(check => ({ home: homeName(check.home_id), check: check.item_label || check.check_type, next_due_on: check.next_due_on, overdue: check.next_due_on < today }));
    }),
    section(async () => {
      const pages = await rows(ctx.db.from("website_homes").select("home_id,published,vacancies,vacancies_updated_on"), "Vacancies");
      return pages.map(page => ({ home: homeName(page.home_id), published: page.published, vacancies: page.vacancies, updated_on: page.vacancies_updated_on }));
    }),
    section(async () => {
      const { data: allowed } = await ctx.db.rpc("my_finance_access");
      if (allowed !== true) return { access: false };
      const since = `${addDays(today, -62).slice(0, 7)}-01`;
      const invoices = await rows(ctx.db.from("finance_invoices").select("invoice_number,customer_name,home_id,period_month,status,amount_gbp,received_gbp,due_on").gte("period_month", since).order("period_month", { ascending: false }), "Invoices");
      const months = {};
      for (const invoice of invoices) {
        const key = invoice.period_month;
        months[key] ??= { invoices: 0, total_gbp: 0, received_gbp: 0, by_status: {} };
        months[key].invoices += 1;
        months[key].total_gbp += Number(invoice.amount_gbp ?? 0);
        months[key].received_gbp += Number(invoice.received_gbp ?? 0);
        months[key].by_status[invoice.status] = (months[key].by_status[invoice.status] ?? 0) + 1;
      }
      const unpaid = await rows(ctx.db.from("finance_invoices").select("invoice_number,customer_name,amount_gbp,received_gbp,due_on,status").eq("status", "Sent").lt("due_on", today), "Unpaid invoices");
      return { access: true, months, overdue_unpaid: unpaid.filter(i => Number(i.received_gbp ?? 0) < Number(i.amount_gbp ?? 0)) };
    }),
  ]);
  return { today, signed_in_as: ctx.user.name, window_days: days, workbook, maintenance, open_incidents_and_risks: cases, qa_monthly_reports: qaReports, website_messages: messages, hr, safety_checks_due: safety, vacancies, finance };
}

// ---------- search and fetch (the shape ChatGPT expects for connectors) ----------

const SEARCHABLE = [
  { prefix: "action", table: "actions", columns: ["reference", "title"], title: r => `${r.reference} · ${r.title}`, url: (o, r) => `${o}/workbook/actions/${r.id}`, select: "id,reference,title" },
  { prefix: "case", table: "qa_records", columns: ["reference", "title"], title: r => `${r.reference || ""} · ${r.kind} · ${r.title}`, url: (o, r) => caseLink(o, r.kind), select: "id,reference,title,kind" },
  { prefix: "message", table: "website_messages", columns: ["name", "message"], title: r => `${r.kind === "feedback" ? "Feedback" : "Enquiry"} from ${r.name || "(no name)"}`, url: (o, r) => `${o}/messages${r.kind === "feedback" ? "/feedback" : ""}`, select: "id,kind,name" },
  { prefix: "employee", table: "hr_employees", columns: ["name", "role_title"], title: r => `${r.name} · ${r.role_title || "staff"}`, url: o => `${o}/hr/employees`, select: "id,name,role_title" },
  { prefix: "candidate", table: "hr_recruitment_candidates", columns: ["candidate_name", "role_title"], title: r => `Candidate ${r.candidate_name} · ${r.role_title || ""}`, url: o => `${o}/hr/recruitment`, select: "id,candidate_name,role_title" },
  { prefix: "role", table: "hr_job_roles", columns: ["title"], title: r => `Job role · ${r.title}`, url: o => `${o}/hr/vacancies`, select: "id,title" },
  { prefix: "home", table: "qa_homes", columns: ["name", "neighbourhood"], title: r => `Home · ${r.name}`, url: (o, r) => `${o}/homes/${r.id}`, select: "id,name" },
  { prefix: "manager", table: "managers", columns: ["name", "role_title"], title: r => `${r.name} · ${r.role_title || "manager"}`, url: o => `${o}/config/users`, select: "id,name,role_title" },
  { prefix: "invoice", table: "finance_invoices", columns: ["invoice_number", "customer_name"], title: r => `Invoice ${r.invoice_number} · ${r.customer_name}`, url: o => `${o}/finance/invoices`, select: "id,invoice_number,customer_name" },
];

async function search(ctx, query) {
  const term = orTerm(query);
  if (term.length < 2) return [];
  const found = await Promise.all(SEARCHABLE.map(async source => {
    const { data } = await ctx.db.from(source.table).select(source.select).or(source.columns.map(column => `${column}.ilike.*${term}*`).join(",")).limit(8);
    return (data ?? []).map(row => ({ id: `${source.prefix}:${row.id}`, title: source.title(row), url: source.url(ctx.origin, row) }));
  }));
  return found.flat();
}

async function fetchRecord(ctx, id) {
  const [prefix, key] = String(id).split(":");
  const source = SEARCHABLE.find(item => item.prefix === prefix);
  if (!source || !UUID.test(key || "")) throw new ToolError("Use an id returned by search, such as action:<uuid>.");
  if (prefix === "action") {
    const action = summariseAction(await findAction(ctx, key), ctx.origin, { withUpdates: true });
    return { id, title: `${action.reference} · ${action.title}`, text: JSON.stringify(action, null, 1), url: action.link, metadata: { table: "actions" } };
  }
  const select = prefix === "case" ? "*,actions:qa_record_actions(data),history:qa_record_history(from_status,to_status,changed_at)" : "*";
  const { data, error } = await ctx.db.from(source.table).select(select).eq("id", key).maybeSingle();
  if (error) throw new ToolError(error.message);
  if (!data) throw new ToolError("This record is not available.");
  const clean = withholdSensitive(data);
  return { id, title: source.title(clean), text: JSON.stringify(clean, null, 1), url: source.url(ctx.origin, clean), metadata: { table: source.table } };
}

// ---------- Registration ----------

const READ = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const WRITE = { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: false };

export function registerPearlTools(server, ctx) {
  const tool = (name, config, handler) => server.registerTool(name, config, async (args) => {
    try { return await handler(args ?? {}); }
    catch (error) { return failure(error instanceof ToolError ? error.message : error instanceof Error ? `The dashboard could not complete this: ${error.message}` : "The dashboard could not complete this."); }
  });

  tool("dashboard_overview", {
    title: "Dashboard overview",
    description: "Snapshot of Pearl today: open and overdue workbook actions, open maintenance jobs, open incidents and risks, monthly QA report status, new website messages, staff compliance and safety checks due, vacancies and (with finance access) invoices. Start here for 'what needs my attention'.",
    inputSchema: { window_days: z.number().int().min(1).max(90).optional().describe("How many days ahead count as 'due soon'. Default 14.") },
    annotations: READ,
  }, async ({ window_days }) => text(await overview(ctx, window_days ?? 14)));

  tool("list_workbook_actions", {
    title: "List workbook actions",
    description: "Leadership Workbook actions with their calculated status (Not Started, In Progress, At Risk, Extended, Overdue, Awaiting sign-off, Completed), owners, support, deadline and latest review.",
    inputSchema: {
      status: z.array(z.enum(["Not Started", "In Progress", "At Risk", "Extended", "Overdue", "Awaiting sign-off", "Completed"])).optional().describe("Only these statuses."),
      person: z.string().optional().describe("Only actions where this manager is owner or support (name or part of it)."),
      workstream: z.string().optional().describe("Only this workstream (name or part of it)."),
      include_closed: z.boolean().optional().describe("Include completed and signed-off actions. Default false."),
      due_within_days: z.number().int().min(0).max(365).optional().describe("Only actions due within this many days (overdue included)."),
      limit: z.number().int().min(1).max(300).optional(),
    },
    annotations: READ,
  }, async ({ status, person, workstream, include_closed, due_within_days, limit }) => {
    const today = todayInLondon();
    let list = await loadActions(ctx);
    if (!include_closed && !status?.includes("Completed")) list = list.filter(action => !isActionClosed(action));
    if (status?.length) list = list.filter(action => status.includes(effectiveStatus(action)));
    if (person) { const needle = person.trim().toLowerCase(); list = list.filter(action => (action.participants ?? []).some(p => p.manager?.name?.toLowerCase().includes(needle))); }
    if (workstream) { const needle = workstream.trim().toLowerCase(); list = list.filter(action => action.workstream?.name?.toLowerCase().includes(needle)); }
    if (due_within_days !== undefined) { const until = addDays(today, due_within_days); list = list.filter(action => { const due = action.extended_deadline || action.deadline; return due && due <= until; }); }
    const all = list.map(action => summariseAction(action, ctx.origin));
    const { rows: shown, truncated } = fitRows(all.slice(0, limit ?? 150));
    return text({ today, total: all.length, returned: shown.length, truncated, actions: shown });
  });

  tool("get_workbook_action", {
    title: "Get workbook action",
    description: "One workbook action with every review entry, owners, support and sign-off.",
    inputSchema: { action: z.string().describe("Action reference (for example HR03) or id.") },
    annotations: READ,
  }, async ({ action }) => text(summariseAction(await findAction(ctx, action), ctx.origin, { withUpdates: true })));

  tool("list_data_tables", {
    title: "List data tables",
    description: "Every table you can query with query_table, grouped by area (workbook, people, homes, qa, maintenance, hr, messages, finance, admin), with what it holds and its columns.",
    inputSchema: { area: z.enum(["workbook", "people", "homes", "qa", "maintenance", "hr", "messages", "finance", "admin"]).optional() },
    annotations: READ,
  }, async ({ area }) => {
    const columns = await ctx.schemaColumns().catch(() => ({}));
    const tables = Object.entries(TABLES).filter(([, [group]]) => !area || group === area).map(([name, [group, about]]) => ({ table: name, area: group, about, columns: (columns[name] ?? []).filter(column => !WITHHELD_KEYS.has(column)) }));
    return text({ note: "Maintenance jobs, incidents and risks are rows of qa_records (column kind). Join homes with qa_homes(name). Money is GBP; dates are UK time.", tables });
  });

  tool("query_table", {
    title: "Query a table",
    description: "Read rows from any dashboard table (see list_data_tables) with filters, ordering and paging. You only see what the signed-in person can see in the dashboard. Related tables can be embedded in select, for example select='reference,title,home:qa_homes(name)'.",
    inputSchema: {
      table: z.enum(Object.keys(TABLES)),
      select: z.string().optional().describe("Columns, PostgREST style. Default *. JSON fields: data->>priority. Rename: priority:data->>priority."),
      filters: z.array(z.object({
        column: z.string().describe("Column name, or a JSON path such as data->>priority."),
        op: z.enum(["eq", "neq", "gt", "gte", "lt", "lte", "like", "ilike", "is", "in", "contains"]),
        value: z.union([z.string(), z.number(), z.boolean(), z.null(), z.array(z.union([z.string(), z.number()]))]).describe("For ilike use % as wildcard. For is use null, true or false. For in use a list."),
      })).optional(),
      order_by: z.string().optional().describe("Column to sort by."),
      ascending: z.boolean().optional().describe("Default false (newest or largest first)."),
      limit: z.number().int().min(1).max(500).optional().describe("Default 50."),
      offset: z.number().int().min(0).optional(),
      count_only: z.boolean().optional().describe("Return only how many rows match."),
    },
    annotations: READ,
  }, async ({ table, select, filters, order_by, ascending, limit, offset, count_only }) => {
    let columns = checkSelect(select);
    if (table === "finance_settings" && columns === "*") columns = "id,company_name,trading_name,address,company_number,website,queries_email,bank_name,account_name,thanks_line,monthly_expense_budget_gbp,updated_at";
    let query = ctx.db.from(table).select(count_only ? "*" : columns, { count: "exact", head: Boolean(count_only) });
    for (const filter of filters ?? []) query = applyFilter(query, filter);
    if (count_only) {
      const { count, error } = await query;
      if (error) throw new ToolError(error.message);
      return text({ table, count });
    }
    if (order_by) query = query.order(checkColumn(order_by), { ascending: Boolean(ascending), nullsFirst: false });
    const start = offset ?? 0;
    query = query.range(start, start + (limit ?? 50) - 1);
    const { data, count, error } = await query;
    if (error) throw new ToolError(error.message);
    const { rows: shown, truncated } = fitRows(withholdSensitive(data ?? []));
    return text({ table, total_matching: count, offset: start, returned: shown.length, truncated, ...(truncated ? { hint: "Ask for fewer columns or a smaller limit to see the rest." } : {}), rows: shown });
  });

  tool("search", {
    title: "Search the dashboard",
    description: "Search workbook actions, maintenance jobs, incidents and risks, website messages, staff, candidates, job roles, homes, managers and invoices by name, title or reference. Returns ids to use with fetch.",
    inputSchema: { query: z.string().describe("Words to look for.") },
    annotations: READ,
  }, async ({ query }) => text({ results: await search(ctx, query) }));

  tool("fetch", {
    title: "Fetch a record",
    description: "Full details of one record found with search (id such as action:<uuid> or case:<uuid>).",
    inputSchema: { id: z.string() },
    annotations: READ,
  }, async ({ id }) => text(await fetchRecord(ctx, id)));

  // ---------- Changes ----------

  tool("create_workbook_action", {
    title: "Create workbook action",
    description: "Add a Leadership Workbook action. Confirm the title, workstream, owners and deadline with the user first.",
    inputSchema: {
      title: z.string().min(5).max(1000),
      workstream: z.string().describe("Workstream name (or part of it)."),
      owners: z.array(z.string()).optional().describe("Lead manager names. Default: the signed-in person."),
      support: z.string().optional().describe("Optional support manager name."),
      priority: z.enum(["High", "Medium", "Low"]).optional(),
      deadline: isoDate.optional(),
    },
    annotations: WRITE,
  }, async ({ title, workstream, owners, support, priority, deadline }) => {
    const stream = await findOne(ctx, "workstreams", "name", workstream, "workstream", "id,name");
    const ownerRows = [];
    for (const name of owners ?? []) ownerRows.push(await findOne(ctx, "managers", "name", name, "manager", "id,name"));
    if (!ownerRows.length && ctx.user.managerId) ownerRows.push({ id: ctx.user.managerId, name: ctx.user.name });
    const supportRow = support ? await findOne(ctx, "managers", "name", support, "manager", "id,name") : null;
    // References are unique across all actions, so read them all (references only).
    const existing = await rows((ctx.admin ?? ctx.db).from("actions").select("reference,workstream_id"), "References");
    const all = existing.map(a => a.reference);
    const inStream = existing.filter(a => a.workstream_id === stream.id).map(a => a.reference);
    let created = null;
    for (let attempt = 0; attempt < 20 && !created; attempt += 1) {
      const reference = nextActionReference(stream.name, inStream, all);
      const { data, error } = await ctx.db.from("actions").insert({ reference, title: title.trim(), workstream_id: stream.id, priority: priority ?? null, base_status: "Not Started", date_added: todayInLondon(), deadline: deadline ?? null }).select("id,reference").single();
      if (data) created = data;
      else if (error?.code === "23505") all.push(reference);
      else throw new ToolError(error?.message || "Could not create the action.");
    }
    if (!created) throw new ToolError("Could not allocate a reference. Try again.");
    const ownerIds = [...new Set(ownerRows.map(o => o.id))];
    const participants = ownerIds.map((managerId, index) => ({ action_id: created.id, manager_id: managerId, responsibility_type: ownerIds.length > 1 ? "Joint owner" : "Owner", responsibility_text: ownerIds.length > 1 ? "Jointly lead delivery" : "Lead delivery", source_workbook: "dashboard", source_row: index + 1 }));
    if (supportRow && !ownerIds.includes(supportRow.id)) participants.push({ action_id: created.id, manager_id: supportRow.id, responsibility_type: "Support", responsibility_text: "Support lead managers", source_workbook: "dashboard", source_row: participants.length + 1 });
    if (participants.length) {
      const { error } = await ctx.db.from("action_participants").insert(participants);
      if (error) { await ctx.db.from("actions").delete().eq("id", created.id); throw new ToolError(`The action was not created: ${error.message}`); }
    }
    return text({ ok: true, message: `Action ${created.reference} created.`, action: summariseAction(await findAction(ctx, created.id), ctx.origin) });
  });

  tool("update_workbook_action", {
    title: "Update workbook action",
    description: "Change an action's title, status (Not Started, In Progress, At Risk), priority, deadline or extended deadline. To complete an action use sign_off_workbook_action.",
    inputSchema: {
      action: z.string().describe("Action reference or id."),
      title: z.string().min(5).max(1000).optional(),
      status: z.enum(["Not Started", "In Progress", "At Risk"]).optional(),
      priority: z.enum(["High", "Medium", "Low", "None"]).optional(),
      deadline: isoDate.nullable().optional(),
      extended_deadline: isoDate.nullable().optional().describe("New agreed deadline; null removes the extension."),
    },
    annotations: WRITE,
  }, async ({ action, title, status, priority, deadline, extended_deadline }) => {
    const current = await findAction(ctx, action);
    const payload = {};
    if (title !== undefined) payload.title = title.trim();
    if (status !== undefined) payload.base_status = status;
    if (priority !== undefined) payload.priority = priority === "None" ? null : priority;
    if (deadline !== undefined) payload.deadline = deadline;
    if (extended_deadline !== undefined) payload.extended_deadline = extended_deadline;
    if (!Object.keys(payload).length) throw new ToolError("Say what to change.");
    const { data, error } = await ctx.db.from("actions").update(payload).eq("id", current.id).select("id").maybeSingle();
    if (error) throw new ToolError(error.message);
    if (!data) throw new ToolError("You do not have permission to edit this action.");
    return text({ ok: true, message: `Action ${current.reference} updated.`, action: summariseAction(await findAction(ctx, current.id), ctx.origin) });
  });

  tool("add_workbook_review", {
    title: "Add workbook review",
    description: "Add a review entry to an action (progress comments, barriers, outcome, director's comments, next review date).",
    inputSchema: {
      action: z.string().describe("Action reference or id."),
      comments: z.string().max(4000).optional(),
      directors_comments: z.string().max(4000).optional(),
      barriers: z.string().max(4000).optional(),
      outcome: z.string().max(4000).optional(),
      evidence: z.string().max(4000).optional(),
      follow_up: z.string().max(4000).optional(),
      lessons_learned: z.string().max(4000).optional(),
      next_review_at: isoDate.optional(),
      review_date: isoDate.optional().describe("Default today."),
    },
    annotations: WRITE,
  }, async ({ action, review_date, ...fields }) => {
    const current = await findAction(ctx, action);
    const entries = Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, typeof value === "string" ? value.trim() || null : value ?? null]));
    if (!Object.values(entries).some(Boolean)) throw new ToolError("Write at least a comment.");
    const { error } = await ctx.db.from("action_updates").insert({ action_id: current.id, review_date: review_date ?? todayInLondon(), ...entries });
    if (error) throw new ToolError(error.message);
    return text({ ok: true, message: `Review added to ${current.reference}.`, link: `${ctx.origin}/workbook/actions/${current.id}` });
  });

  tool("sign_off_workbook_action", {
    title: "Sign off workbook action",
    description: "Mark an action completed and signed off. Confirm with the user first.",
    inputSchema: {
      action: z.string().describe("Action reference or id."),
      completed_on: isoDate.optional().describe("Default today."),
      signer_name: z.string().max(120).optional().describe("Default the signed-in person's name."),
    },
    annotations: WRITE,
  }, async ({ action, completed_on, signer_name }) => {
    const current = await findAction(ctx, action);
    const { error } = await ctx.db.rpc("sign_off_action", { action_uuid: current.id, signer_name: signer_name?.trim() || ctx.user.name });
    if (error) throw new ToolError(error.message);
    const { data, error: completeError } = await ctx.db.from("actions").update({ completed_at: completed_on ?? todayInLondon() }).eq("id", current.id).select("id").maybeSingle();
    if (completeError) throw new ToolError(completeError.message);
    if (!data) throw new ToolError("Signed off, but you do not have permission to set the completion date.");
    return text({ ok: true, message: `Action ${current.reference} signed off.`, action: summariseAction(await findAction(ctx, current.id), ctx.origin) });
  });

  tool("update_maintenance_job", {
    title: "Update maintenance job",
    description: "Move a maintenance job through Reported, In progress, Awaiting external and Completed, and set its owner, dates and resolution. In progress and Awaiting external need owner, started_on and due_on; Completed needs closed_on and resolution.",
    inputSchema: {
      job: z.string().describe("Maintenance reference (for example MAINT-0012) or id."),
      status: z.enum(["Reported", "In progress", "Awaiting external", "Completed"]).optional(),
      owner: z.string().max(200).optional(),
      priority: z.enum(["Low", "Moderate", "High", "Urgent"]).optional(),
      started_on: isoDate.optional(),
      due_on: isoDate.optional(),
      closed_on: isoDate.optional(),
      resolution: z.string().max(4000).optional(),
    },
    annotations: WRITE,
  }, async ({ job, status, ...fields }) => {
    const record = await findCase(ctx, job, "*,actions:qa_record_actions(id,data)");
    if (record.kind !== "maintenance") throw new ToolError(`${record.reference || job} is not a maintenance job.`);
    if (record.is_draft) throw new ToolError("This job is still a draft in the dashboard.");
    const data = { ...record.data };
    for (const [key, value] of Object.entries(fields)) if (value !== undefined) data[key] = typeof value === "string" ? value.trim() : value;
    const actions = (record.actions ?? []).map(action => ({ id: action.id, ...action.data }));
    const next = { id: record.id, version: record.version, kind: record.kind, home_id: record.home_id, occurred_on: record.occurred_on, title: record.title, status: status ?? record.status, data, is_draft: false, schema_version: 2, actions, reviews: [] };
    const problems = maintenanceProblems(next);
    if (problems.length) throw new ToolError(`To save this the job needs: ${problems.join("; ")}.`);
    const { error } = await ctx.db.rpc("qa_save_case", { content: next });
    if (error) throw new ToolError(error.message);
    return text({ ok: true, message: `Maintenance job ${record.reference || ""} saved as ${next.status}.`, link: caseLink(ctx.origin, "maintenance") });
  });

  tool("add_case_follow_up", {
    title: "Add follow-up note",
    description: "Add a dated follow-up note to a maintenance job, incident or risk.",
    inputSchema: { reference: z.string().describe("Case reference or id."), note: z.string().min(2).max(4000) },
    annotations: WRITE,
  }, async ({ reference, note }) => {
    const record = await findCase(ctx, reference, "id,reference,kind,version");
    const { error } = await ctx.db.rpc("qa_append_case_note", { target: record.id, expected_version: record.version, note: note.trim() });
    if (error) throw new ToolError(error.message);
    return text({ ok: true, message: `Follow-up added to ${record.reference || reference}.`, link: caseLink(ctx.origin, record.kind) });
  });

  tool("update_website_message", {
    title: "Update website message",
    description: "Change the status of an enquiry or feedback message (New, In progress, Closed) and/or add an internal note.",
    inputSchema: {
      message_id: z.string().describe("Message id (from dashboard_overview, search or query_table on website_messages)."),
      status: z.enum(["New", "In progress", "Closed"]).optional(),
      internal_note: z.string().max(4000).optional().describe("Added to the end of the internal notes with today's date."),
    },
    annotations: WRITE,
  }, async ({ message_id, status, internal_note }) => {
    const id = String(message_id).replace(/^message:/, "");
    if (!UUID.test(id)) throw new ToolError("Use the message id.");
    const { data: current, error } = await ctx.db.from("website_messages").select("id,kind,name,status,internal_notes,version").eq("id", id).maybeSingle();
    if (error) throw new ToolError(error.message);
    if (!current) throw new ToolError("This message is not available.");
    if (!status && !internal_note?.trim()) throw new ToolError("Say the new status or the note to add.");
    const notes = internal_note?.trim() ? [current.internal_notes?.trim(), `${todayInLondon()} · ${ctx.user.name}: ${internal_note.trim()}`].filter(Boolean).join("\n") : current.internal_notes;
    const { data, error: saveError } = await ctx.db.from("website_messages").update({ status: status ?? current.status, internal_notes: notes, version: current.version + 1 }).eq("id", id).eq("version", current.version).select("id,status").maybeSingle();
    if (saveError) throw new ToolError(saveError.message);
    if (!data) throw new ToolError("This message changed in the meantime. Read it again and retry.");
    return text({ ok: true, message: `Message from ${current.name || "(no name)"} is now ${data.status}.` });
  });

  tool("update_home_vacancies", {
    title: "Update home vacancies",
    description: "Set how many placement vacancies a home shows on the public website (0 to 50).",
    inputSchema: { home: z.string().describe("Home name, for example Sapphire."), vacancies: z.number().int().min(0).max(50) },
    annotations: WRITE,
  }, async ({ home, vacancies }) => {
    const found = await findOne(ctx, "qa_homes", "name", home, "home", "id,name");
    const { data: page, error } = await ctx.db.from("website_homes").select("id,version,vacancies").eq("home_id", found.id).maybeSingle();
    if (error) throw new ToolError(error.message);
    if (!page) throw new ToolError(`${found.name} has no website page yet. Create it in Homes first.`);
    const { data, error: saveError } = await ctx.db.from("website_homes").update({ vacancies, vacancies_updated_on: todayInLondon(), version: page.version + 1 }).eq("id", page.id).eq("version", page.version).select("id").maybeSingle();
    if (saveError) throw new ToolError(saveError.message);
    if (!data) throw new ToolError("This page changed in the meantime, or you cannot edit it. Try again.");
    return text({ ok: true, message: `${found.name} now shows ${vacancies} ${vacancies === 1 ? "vacancy" : "vacancies"} (was ${page.vacancies ?? "not set"}).` });
  });

  tool("update_recruitment_candidate", {
    title: "Update recruitment candidate",
    description: "Move a candidate through the recruitment pipeline and record interview, references, DBS or notes.",
    inputSchema: {
      candidate: z.string().describe("Candidate name or id."),
      stage: z.enum(["Applied", "Shortlisted", "Interview", "References", "Offer", "Hired", "Withdrawn"]).optional(),
      interview_on: isoDate.nullable().optional(),
      references_status: z.enum(["Pending", "In progress", "Verified"]).optional(),
      dbs_status: z.enum(["Pending", "In progress", "Cleared", "Concern"]).optional(),
      note: z.string().max(4000).optional().describe("Added to the end of the notes with today's date."),
    },
    annotations: WRITE,
  }, async ({ candidate, note, ...fields }) => {
    const found = await findOne(ctx, "hr_recruitment_candidates", "candidate_name", String(candidate).replace(/^candidate:/, ""), "candidate", "id,candidate_name,stage,notes,version");
    const payload = Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined));
    if (note?.trim()) payload.notes = [found.notes?.trim(), `${todayInLondon()} · ${ctx.user.name}: ${note.trim()}`].filter(Boolean).join("\n");
    if (!Object.keys(payload).length) throw new ToolError("Say what to change.");
    const { data, error } = await ctx.db.from("hr_recruitment_candidates").update({ ...payload, version: found.version + 1 }).eq("id", found.id).eq("version", found.version).select("id,stage").maybeSingle();
    if (error) throw new ToolError(error.message);
    if (!data) throw new ToolError("This candidate changed in the meantime, or you cannot edit it. Try again.");
    return text({ ok: true, message: `${found.candidate_name} saved (stage ${data.stage}).` });
  });

  tool("approve_qa_report", {
    title: "Approve monthly QA report",
    description: "Approve a submitted monthly QA report of a home. Confirm the home and month with the user first.",
    inputSchema: { submission_id: z.string().describe("Monthly report id (qa_submissions.id).") },
    annotations: WRITE,
  }, async ({ submission_id }) => {
    if (!UUID.test(submission_id)) throw new ToolError("Use the report id from qa_submissions.");
    const { error } = await ctx.db.rpc("qa_approve_submission", { target_submission_id: submission_id });
    if (error) throw new ToolError(error.message);
    return text({ ok: true, message: "Monthly report approved.", link: `${ctx.origin}/qa/monthly-reports/${submission_id}` });
  });
}

export const SERVER_INSTRUCTIONS = [
  "You are connected to the internal dashboard of Pearl Connexions CIC, which runs supported living homes in South London. You act as the signed-in director and see exactly what they see in the dashboard.",
  "Dates are UK time (Europe/London) and money is GBP. Homes use gem names: Sapphire, Garnet, Ruby, Emerald and Onyx are Supported Living; Hematite is Supported Accommodation for 16 to 17 year olds.",
  "Start with dashboard_overview for a status summary, list_workbook_actions for the Leadership Workbook, and list_data_tables then query_table for anything else. Maintenance jobs, incidents and risks are rows of qa_records.",
  "People supported are recorded by codes, aliases or initials: never try to identify them. Finance and HR data are confidential: share them only with the signed-in person.",
  "Before any change, tell the user exactly what will change and wait for their confirmation. Every change is saved in the dashboard's activity log under their name.",
].join(" ");
