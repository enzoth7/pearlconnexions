// Messages sent from the public website: contact enquiries, and feedback or complaints.

export type MessageKind = "enquiry" | "feedback";
export const messageStatuses = ["New", "In progress", "Closed"] as const;
export type WebsiteMessage = {
  id: string; kind: MessageKind; name: string; email: string; phone: string; contact: string; service: string; area: string;
  message: string; status: typeof messageStatuses[number]; internal_notes: string; version: number; created_at: string;
};
export type MessageFilters = { from?: string; text?: string; service?: string; received?: string; status?: string };

/** Name if given, then any contact detail; feedback can be anonymous. */
export function messageSender(row: Pick<WebsiteMessage, "name" | "email" | "contact">) {
  return row.name || row.email || row.contact || "Anonymous";
}

/** Email and telephone to reply to. Feedback has one free field that can hold either. */
export function messageReply(row: Pick<WebsiteMessage, "email" | "phone" | "contact">) {
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.contact);
  const isPhone = !isEmail && row.contact.replace(/\D/g, "").length >= 7;
  return { email: row.email || (isEmail ? row.contact : ""), phone: row.phone || (isPhone ? row.contact : "") };
}

/** Date received in London, optionally with the time. */
export function receivedOn(value: string, withTime = false) {
  return new Date(value).toLocaleString("en-GB", { timeZone: "Europe/London", day: "2-digit", month: "short", year: "numeric", ...(withTime ? { hour: "2-digit", minute: "2-digit" } : {}) });
}

function londonDate(value: string) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/London", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(value));
}

export function filterMessages(rows: WebsiteMessage[], filters: MessageFilters) {
  const has = (value: string, search?: string) => !search || value.toLowerCase().includes(search.toLowerCase());
  return rows.filter(row => has(`${row.name} ${row.email} ${row.phone} ${row.contact}`, filters.from) && has(row.message, filters.text)
    && (!filters.service || row.service === filters.service) && (!filters.status || row.status === filters.status)
    && (!filters.received || londonDate(row.created_at) === filters.received));
}
