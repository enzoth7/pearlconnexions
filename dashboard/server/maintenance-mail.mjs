// Emails admin when a maintenance issue is registered or escalated. The message keeps
// to the reference, home, title and dates: descriptions and photos stay in the dashboard.

const escapeHtml = (value) => String(value ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const oneLine = (value) => String(value ?? "").replace(/\s+/g, " ").trim();

/** Escalations can go to a different address; both default to admin. */
export function maintenanceRecipient(escalated) {
  const admin = process.env.PEARL_MAINTENANCE_EMAIL || "admin@pearlconnexions.com";
  return escalated ? process.env.PEARL_ESCALATION_EMAIL || admin : admin;
}

export function maintenanceEmail({ record, homeName, escalation, link }) {
  const reference = record.reference || "New issue";
  const rows = [
    ["Reference", reference], ["Home", homeName], ["Issue", record.title], ["Category", record.data?.category === "Other" ? record.data?.category_other || "Other" : record.data?.category],
    ["Priority", record.data?.priority], ["Reported", record.occurred_on], ["Target date", record.data?.due_on], ["Status", record.status],
    ...(escalation ? [["Escalated by", escalation.escalated_by_name]] : []),
  ].filter(([, value]) => value);
  const subject = oneLine(`${escalation ? "Escalated maintenance issue" : record.data?.priority === "Urgent" ? "URGENT maintenance issue" : "New maintenance issue"}: ${reference}, ${homeName}`).slice(0, 180);
  const html = `<p>Hello,</p><p>${escalation ? "A maintenance issue has been escalated because the work is stalled." : "A new maintenance issue has been registered."}</p>
<table cellpadding="6" style="border-collapse:collapse;font-family:Arial,sans-serif;font-size:14px" border="1"><tbody>${rows.map(([label, value]) => `<tr><th align="left">${escapeHtml(label)}</th><td>${escapeHtml(value)}</td></tr>`).join("")}</tbody></table>
<p><a href="${escapeHtml(link)}">Open Maintenance in the dashboard</a></p><p>Pearl Connexions</p>`;
  return { subject, html };
}
