"use client";

import { FileText, Pencil, Plus, Trash2, Upload } from "lucide-react";
import { useCallback, useEffect, useId, useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { hrDate, hrFieldClass, londonToday } from "@/components/hr-register-controls";
import { websiteFileUrl } from "@/lib/website-homes";
import { supabase } from "../../../src/shims/supabase";

type Role = {
  id: string; title: string; summary: string; location_text: string; hours_text: string; salary_text: string; closing_on: string | null;
  job_description_path: string | null; job_description_name: string | null; application_form_path: string | null; application_form_name: string | null;
  published: boolean; sort_order: number; version: number;
};
type RoleForm = Omit<Role, "id" | "version">;
type FileKind = "job_description" | "application_form";

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const fileTypes = /^(application\/pdf|application\/msword|application\/vnd\.openxmlformats-officedocument\.wordprocessingml\.document)$/;
const blank: RoleForm = {
  title: "", summary: "", location_text: "Across our South London homes", hours_text: "", salary_text: "", closing_on: null,
  job_description_path: null, job_description_name: null, application_form_path: null, application_form_name: null, published: false, sort_order: 100,
};

function safeName(name: string) {
  return name.normalize("NFKD").replace(/[^\w.-]+/g, "_").slice(-100) || "file";
}

function RoleStatus({ role }: { role: Role }) {
  const closed = role.closing_on && role.closing_on < londonToday();
  const [label, tone] = closed ? ["Closed", "bg-slate-100 text-slate-700"] : role.published ? ["On the website", "bg-emerald-100 text-emerald-900"] : ["Draft", "bg-amber-100 text-amber-900"];
  return <strong className={`inline-block rounded-full px-2.5 py-1 text-xs ${tone}`}>{label}</strong>;
}

function FileField({ label, name, path, busy, onUpload, onRemove }: {
  label: string; name: string | null; path: string | null; busy: boolean; onUpload: (file: File) => void; onRemove: () => void;
}) {
  const inputId = useId();
  return <div className="rounded-xl border border-slate-200 p-4">
    <div className="text-sm font-semibold text-[#102c39]">{label}</div>
    {path ? <div className="mt-2 flex items-center justify-between gap-2 text-sm">
      <a className="flex min-h-11 min-w-0 items-center gap-2 font-medium text-teal-800 underline" href={websiteFileUrl(path)} target="_blank" rel="noopener noreferrer"><FileText size={15} aria-hidden className="shrink-0" /><small className="truncate text-sm">{name ?? "File"}</small></a>
      <button type="button" aria-label={`Remove ${label}`} disabled={busy} className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-rose-700 hover:bg-rose-50" onClick={onRemove}><Trash2 size={16} aria-hidden /></button>
    </div> : <div className="mt-1 text-sm text-slate-600">No file yet. PDF or Word, up to 10 MB.</div>}
    <label htmlFor={inputId} className={`mt-2 inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-teal-800 ${busy ? "pointer-events-none opacity-50" : ""}`}>
      <Upload size={16} aria-hidden />{path ? "Replace file" : "Upload file"}
      <input id={inputId} type="file" accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document" className="sr-only" disabled={busy} onChange={event => { const file = event.target.files?.[0]; if (file) onUpload(file); event.target.value = ""; }} />
    </label>
  </div>;
}

/** HR › Vacancies: job roles published on the Careers page of the website. */
export function HrVacanciesWorkspace() {
  const [rows, setRows] = useState<Role[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [details, setDetails] = useState<Role | null>(null);
  const [editing, setEditing] = useState<Role | "new" | null>(null);
  const [form, setForm] = useState<RoleForm>(blank);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const result = await supabase.from("hr_job_roles").select("*").order("sort_order").order("title");
    setRows((result.data ?? []) as Role[]);
    setError(result.error?.message ?? "");
    setLoading(false);
  }, []);
  useEffect(() => { void load(); }, [load]);

  function open(role?: Role) {
    if (role) { const { id: _id, version: _version, ...rest } = role; setForm(rest); } else setForm(blank);
    setEditing(role ?? "new"); setErrors({}); setError("");
  }
  const set = <K extends keyof RoleForm>(key: K, value: RoleForm[K]) => setForm(current => ({ ...current, [key]: value }));

  async function uploadFile(kind: FileKind, file: File) {
    if (!fileTypes.test(file.type)) { setError("Upload a PDF or Word document."); return; }
    if (file.size > MAX_FILE_BYTES) { setError(`${file.name} is larger than 10 MB.`); return; }
    setBusy(true); setError("");
    const path = `roles/${crypto.randomUUID()}-${safeName(file.name)}`;
    const stored = await supabase.storage.from("website-files").upload(path, file, { contentType: file.type });
    setBusy(false);
    if (stored.error) { setError(stored.error.message); return; }
    setForm(current => ({ ...current, [`${kind}_path`]: path, [`${kind}_name`]: file.name.slice(0, 200) }));
  }

  async function save() {
    const next: Record<string, string> = {};
    if (form.title.trim().length < 2) next.title = "Enter the role title.";
    if (form.published && !form.job_description_path) next.files = "Add the job description before publishing.";
    setErrors(next);
    if (Object.keys(next).length) return;
    const values = { ...form, title: form.title.trim(), summary: form.summary.trim(), location_text: form.location_text.trim(), hours_text: form.hours_text.trim(), salary_text: form.salary_text.trim(), closing_on: form.closing_on || null };
    setBusy(true);
    const previous = editing !== "new" && editing ? editing : null;
    const result = previous
      ? await supabase.from("hr_job_roles").update({ ...values, version: previous.version + 1 }).eq("id", previous.id).eq("version", previous.version).select().maybeSingle()
      : await supabase.from("hr_job_roles").insert(values).select().maybeSingle();
    if (!result.error && result.data && previous) {
      // Files replaced in this edit are removed from the public bucket.
      const stale = [previous.job_description_path, previous.application_form_path].filter((path): path is string => Boolean(path) && path !== values.job_description_path && path !== values.application_form_path);
      if (stale.length) await supabase.storage.from("website-files").remove(stale);
    }
    setBusy(false);
    if (result.error || !result.data) { setError(result.error?.message ?? "This role changed. Reload and try again."); return; }
    setEditing(null); setError(""); await load();
  }

  async function remove(role: Role) {
    if (!window.confirm(`Delete ${role.title}? It will disappear from the website.`)) return;
    setBusy(true);
    const result = await supabase.from("hr_job_roles").delete().eq("id", role.id);
    if (!result.error) {
      const files = [role.job_description_path, role.application_form_path].filter((path): path is string => Boolean(path));
      if (files.length) await supabase.storage.from("website-files").remove(files);
    }
    setBusy(false);
    if (result.error) setError(result.error.message);
    setDetails(null); await load();
  }

  return <div className="space-y-6">
    <header className="flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-3xl font-semibold text-[#102c39]">Vacancies</h1><div className="mt-2 text-sm text-slate-600">Job roles shown on the Careers page of the website. People apply online; applications arrive in Recruitment.</div></div><button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-teal-800 px-5 font-semibold text-white" onClick={() => open()}><Plus size={18} aria-hidden />Add role</button></header>
    {error && !editing && <div role="alert" className="rounded-xl border border-rose-200 bg-white p-4 text-sm text-rose-800">{error}</div>}
    {loading ? <div role="status" className="rounded-2xl border border-slate-200 bg-white p-6">Loading roles…</div> : <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <table className="w-full table-fixed border-collapse text-left text-sm"><caption className="sr-only">Job roles for the website</caption>
        <thead className="bg-[#102c39] text-white"><tr><th scope="col" className="px-4 py-3 font-semibold">Role</th><th scope="col" className="hidden px-4 py-3 font-semibold md:table-cell">Location</th><th scope="col" className="px-4 py-3 font-semibold">Status</th><th scope="col" className="hidden px-4 py-3 font-semibold sm:table-cell">Closes</th><th scope="col" className="hidden px-4 py-3 font-semibold lg:table-cell">Job description</th><th scope="col" className="w-14 px-2 py-3"><div className="sr-only">Details</div></th></tr></thead>
        <tbody className="divide-y divide-slate-200">{rows.map(role => <tr key={role.id}>
          <td className="break-words px-4 py-3 font-semibold text-[#102c39]">{role.title}</td>
          <td className="hidden break-words px-4 py-3 text-slate-700 md:table-cell">{role.location_text || "—"}</td>
          <td className="px-4 py-3"><RoleStatus role={role} /></td>
          <td className="hidden px-4 py-3 sm:table-cell">{role.closing_on ? hrDate(role.closing_on) : "Open"}</td>
          <td className="hidden px-4 py-3 lg:table-cell">{role.job_description_path ? "Uploaded" : "Missing"}</td>
          <td className="px-2 py-2"><button type="button" aria-label={`Show details for ${role.title}`} className="inline-flex size-10 items-center justify-center rounded-xl border border-slate-300 text-teal-800" onClick={() => setDetails(role)}><Plus size={18} aria-hidden /></button></td>
        </tr>)}</tbody>
      </table>
      {!rows.length && <div className="p-8 text-center text-sm text-slate-600">No roles yet. The website shows “No current vacancies”.</div>}
    </div>}

    <Dialog open={Boolean(details)} onOpenChange={value => { if (!value) setDetails(null); }}><DialogContent><DialogHeader><DialogTitle>{details?.title ?? "Role"}</DialogTitle><div className="text-sm text-slate-600">{details?.location_text}</div></DialogHeader>{details && <>
      <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{([
        ["Hours and contract", details.hours_text || "—"], ["Salary", details.salary_text || "—"], ["Closes", details.closing_on ? hrDate(details.closing_on) : "Open"],
        ["On the website", details.published ? "Yes" : "No"], ["Job description", details.job_description_name ?? "Missing"], ["Applications", "Online, from the website"],
      ] as const).map(([label, value]) => <div key={label} className="border-b border-slate-200 pb-2"><dt className="text-xs font-semibold text-slate-500">{label}</dt><dd className="mt-1 break-words text-sm font-medium text-[#102c39]">{value}</dd></div>)}</dl>
      {details.summary && <div><h3 className="text-sm font-semibold text-[#102c39]">Summary</h3><div className="mt-1 whitespace-pre-wrap text-sm">{details.summary}</div></div>}
      <div className="flex flex-wrap justify-end gap-3 border-t border-slate-200 pt-4"><button type="button" disabled={busy} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-rose-700 hover:bg-rose-50" onClick={() => void remove(details)}><Trash2 size={17} aria-hidden />Delete role</button><button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 px-4 text-teal-800" onClick={() => { const role = details; setDetails(null); open(role); }}><Pencil size={17} aria-hidden />Edit role</button></div>
    </>}</DialogContent></Dialog>

    <Dialog open={Boolean(editing)} onOpenChange={value => { if (!value && !busy) { setEditing(null); setError(""); } }}><DialogContent><DialogHeader><DialogTitle>{editing === "new" ? "Add role" : "Edit role"}</DialogTitle></DialogHeader>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <label className="text-sm font-medium">Role title<input className={hrFieldClass} maxLength={120} value={form.title} onChange={event => set("title", event.target.value)} />{errors.title && <div className="mt-1 text-sm text-rose-800">{errors.title}</div>}</label>
        <label className="text-sm font-medium">Location<input className={hrFieldClass} maxLength={120} value={form.location_text} onChange={event => set("location_text", event.target.value)} /></label>
        <label className="text-sm font-medium">Hours and contract<input className={hrFieldClass} maxLength={120} placeholder="e.g. Full-time, permanent" value={form.hours_text} onChange={event => set("hours_text", event.target.value)} /></label>
        <label className="text-sm font-medium">Salary<input className={hrFieldClass} maxLength={120} placeholder="e.g. £12.60 per hour" value={form.salary_text} onChange={event => set("salary_text", event.target.value)} /></label>
        <label className="text-sm font-medium">Closing date<input type="date" className={hrFieldClass} value={form.closing_on ?? ""} onChange={event => set("closing_on", event.target.value || null)} /></label>
        <label className="text-sm font-medium">Order on the website<input type="number" min={0} max={999} className={hrFieldClass} value={form.sort_order} onChange={event => set("sort_order", Number(event.target.value) || 0)} /></label>
      </div>
      <label className="text-sm font-medium">Summary<textarea className={hrFieldClass + " py-2"} rows={3} maxLength={600} value={form.summary} onChange={event => set("summary", event.target.value)} /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <FileField label="Job description" name={form.job_description_name} path={form.job_description_path} busy={busy} onUpload={file => void uploadFile("job_description", file)} onRemove={() => setForm(current => ({ ...current, job_description_path: null, job_description_name: null }))} />
        <div className="rounded-xl border border-slate-200 p-4 text-sm text-slate-600"><div className="font-semibold text-[#102c39]">Applications</div><div className="mt-1">People apply online from the Careers page and can attach a CV. Each application appears in HR › Recruitment.</div></div>
      </div>
      {errors.files && <div className="text-sm text-rose-800">{errors.files}</div>}
      <label className="flex min-h-11 items-center gap-3 text-sm font-medium"><input type="checkbox" className="size-5 accent-teal-800" checked={form.published} onChange={event => set("published", event.target.checked)} />Show this role on the website</label>
      {error && <div role="alert" className="text-sm text-rose-800">{error}</div>}
      <div className="flex justify-end gap-3"><button type="button" className="min-h-11 rounded-xl border border-slate-300 px-4" onClick={() => setEditing(null)}>Cancel</button><button type="button" className="min-h-11 rounded-xl bg-teal-800 px-5 font-semibold text-white disabled:opacity-50" disabled={busy} onClick={() => void save()}>{busy ? "Saving…" : "Save role"}</button></div>
    </DialogContent></Dialog>
  </div>;
}
