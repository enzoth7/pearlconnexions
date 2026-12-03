"use client";

import { Mail, Phone, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { HrFilterHeader, hrFieldClass } from "@/components/hr-register-controls";
import { MaintenanceSelectField } from "@/components/maintenance-select";
import { filterMessages, messageReply, messageSender, messageStatuses, receivedOn, type MessageFilters, type MessageKind, type WebsiteMessage } from "@/lib/website-messages";
import { supabase } from "../../../src/shims/supabase";

const copy = {
  enquiry: { title: "Enquiries", intro: "Messages sent from the Contact page of the website.", empty: "No enquiries yet." },
  feedback: { title: "Feedback and complaints", intro: "Messages sent from the Feedback page of the website. Name and contact details are optional.", empty: "No feedback or complaints yet." },
} as const;
const statusTone: Record<WebsiteMessage["status"], string> = {
  New: "bg-sky-100 text-sky-900",
  "In progress": "bg-amber-100 text-amber-900",
  Closed: "bg-emerald-100 text-emerald-900",
};

function StatusPill({ status }: { status: WebsiteMessage["status"] }) {
  return <strong className={`inline-block rounded-full px-2.5 py-1 text-xs ${statusTone[status]}`}>{status}</strong>;
}

/** Inbox for one kind of website message. */
export function WebsiteMessagesWorkspace({ kind, canDelete }: { kind: MessageKind; canDelete: boolean }) {
  const [rows, setRows] = useState<WebsiteMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState<MessageFilters>({});
  const [open, setOpen] = useState<WebsiteMessage | null>(null);
  const [status, setStatus] = useState<WebsiteMessage["status"]>("New");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const result = await supabase.from("website_messages").select("*").eq("kind", kind).order("created_at", { ascending: false });
    setRows((result.data ?? []) as WebsiteMessage[]);
    setError(result.error?.message ?? "");
    setLoading(false);
  }, [kind]);
  useEffect(() => { void load(); }, [load]);

  function show(row: WebsiteMessage) { setOpen(row); setStatus(row.status); setNotes(row.internal_notes); setError(""); }
  const set = (patch: MessageFilters) => setFilters(current => ({ ...current, ...patch }));
  const visible = filterMessages(rows, filters);

  async function save() {
    if (!open) return;
    setBusy(true);
    const result = await supabase.from("website_messages").update({ status, internal_notes: notes.trim(), version: open.version + 1 }).eq("id", open.id).eq("version", open.version).select().maybeSingle();
    setBusy(false);
    if (result.error || !result.data) { setError(result.error?.message ?? "This message changed. Close it and open it again."); return; }
    setOpen(null);
    await load();
  }

  async function remove() {
    if (!open || !window.confirm("Delete this message permanently?")) return;
    setBusy(true);
    const result = await supabase.from("website_messages").delete().eq("id", open.id);
    setBusy(false);
    if (result.error) { setError(result.error.message); return; }
    setOpen(null);
    await load();
  }

  const reply = open ? messageReply(open) : null;
  return <div className="space-y-6">
    <header><h1 className="text-3xl font-semibold text-[#102c39]">{copy[kind].title}</h1><div className="mt-2 text-sm text-slate-600">{copy[kind].intro}</div></header>
    {error && !open && <div role="alert" className="rounded-xl border border-rose-200 bg-white p-4 text-sm text-rose-800">{error}</div>}
    {loading ? <div role="status" className="rounded-2xl border border-slate-200 bg-white p-6">Loading messages…</div> : <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <table className="w-full table-fixed border-collapse text-left text-sm"><caption className="sr-only">{copy[kind].title} from the website</caption>
        <thead className="bg-[#102c39] text-white"><tr>
          <th scope="col" className="px-4 py-2"><HrFilterHeader dark id={`${kind}-from`} label="From" value={filters.from ?? ""} onChange={from => set({ from })} /></th>
          <th scope="col" className="hidden px-4 py-2 md:table-cell"><HrFilterHeader dark id={`${kind}-text`} label="Message" value={filters.text ?? ""} onChange={text => set({ text })} /></th>
          {kind === "enquiry" && <th scope="col" className="hidden px-4 py-2 lg:table-cell"><HrFilterHeader dark id="enquiry-service" label="Service" value={filters.service ?? ""} options={[...new Set(rows.map(row => row.service).filter(Boolean))].sort()} onChange={service => set({ service })} /></th>}
          <th scope="col" className="hidden w-40 px-4 py-2 sm:table-cell"><HrFilterHeader dark id={`${kind}-received`} label="Received" type="date" value={filters.received ?? ""} onChange={received => set({ received })} /></th>
          <th scope="col" className="w-36 px-4 py-2"><HrFilterHeader dark id={`${kind}-status`} label="Status" value={filters.status ?? ""} options={[...messageStatuses]} onChange={value => set({ status: value })} /></th>
          <th scope="col" className="w-14 px-2 py-2"><div className="sr-only">Details</div></th>
        </tr></thead>
        <tbody className="divide-y divide-slate-200">{visible.map(row => <tr key={row.id}>
          <td className="break-words px-4 py-3 font-semibold text-[#102c39]">{messageSender(row)}</td>
          <td className="hidden px-4 py-3 text-slate-700 md:table-cell"><div className="truncate">{row.message}</div></td>
          {kind === "enquiry" && <td className="hidden break-words px-4 py-3 text-slate-700 lg:table-cell">{row.service || "—"}</td>}
          <td className="hidden px-4 py-3 text-slate-700 sm:table-cell">{receivedOn(row.created_at)}</td>
          <td className="px-4 py-3"><StatusPill status={row.status} /></td>
          <td className="px-2 py-2"><button type="button" aria-label={`Open the message from ${messageSender(row)}`} className="inline-flex size-10 items-center justify-center rounded-xl border border-slate-300 text-teal-800" onClick={() => show(row)}><Plus size={18} aria-hidden /></button></td>
        </tr>)}</tbody>
      </table>
      {!visible.length && <div className="p-8 text-center text-sm text-slate-600">{rows.length ? "No messages match these filters." : copy[kind].empty}</div>}
    </div>}

    <Dialog open={Boolean(open)} onOpenChange={value => { if (!value && !busy) { setOpen(null); setError(""); } }}><DialogContent><DialogHeader><DialogTitle>{open ? messageSender(open) : "Message"}</DialogTitle><div className="text-sm text-slate-600">{open ? `Received ${receivedOn(open.created_at, true)}` : ""}</div></DialogHeader>{open && <>
      {reply && (reply.email || reply.phone) && <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm">
        {reply.email && <a className="inline-flex min-h-11 items-center gap-2 font-medium text-teal-800 underline" href={`mailto:${reply.email}`}><Mail size={15} aria-hidden />{reply.email}</a>}
        {reply.phone && <a className="inline-flex min-h-11 items-center gap-2 font-medium text-teal-800 underline" href={`tel:${reply.phone.replace(/[^\d+]/g, "")}`}><Phone size={15} aria-hidden />{reply.phone}</a>}
      </div>}
      {kind === "enquiry" && <dl className="grid gap-4 sm:grid-cols-2">{([["Service", open.service], ["Preferred area", open.area]] as const).map(([label, value]) => <div key={label} className="border-b border-slate-200 pb-2"><dt className="text-xs font-semibold text-slate-500">{label}</dt><dd className="mt-1 text-sm font-medium text-[#102c39]">{value || "—"}</dd></div>)}</dl>}
      <div><h3 className="text-sm font-semibold text-[#102c39]">Message</h3><div className="mt-1 whitespace-pre-wrap break-words text-sm leading-relaxed">{open.message}</div></div>
      <div className="grid gap-4 border-t border-slate-200 pt-4 sm:grid-cols-[14rem_1fr]">
        <MaintenanceSelectField name="message-status" label="Status" value={status} options={[...messageStatuses]} onChange={value => setStatus(value as WebsiteMessage["status"])} />
        <label className="text-sm font-medium">Internal notes<textarea className={hrFieldClass + " py-2"} rows={3} maxLength={4000} value={notes} onChange={event => setNotes(event.target.value)} /></label>
      </div>
      {error && <div role="alert" className="text-sm text-rose-800">{error}</div>}
      <div className="flex flex-wrap justify-end gap-3 border-t border-slate-200 pt-4">
        {canDelete && <button type="button" disabled={busy} className="mr-auto inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-rose-700 hover:bg-rose-50" onClick={() => void remove()}><Trash2 size={17} aria-hidden />Delete</button>}
        <button type="button" className="min-h-11 rounded-xl border border-slate-300 px-4" onClick={() => setOpen(null)}>Close</button>
        <button type="button" disabled={busy} className="min-h-11 rounded-xl bg-teal-800 px-5 font-semibold text-white disabled:opacity-50" onClick={() => void save()}>{busy ? "Saving…" : "Save"}</button>
      </div>
    </>}</DialogContent></Dialog>
  </div>;
}
