"use client";

import { Camera, Trash2, TriangleAlert } from "lucide-react";
import { useCallback, useEffect, useId, useState } from "react";
import { captureField } from "@/components/maintenance-select";
import { currentUserId, escalateIssue, loadPhotos, notifyAdmin, openEscalation, photoProblem, photoTypes, removePhoto, resolveEscalation, uploadPhotos, type MaintenanceEscalation, type MaintenancePhoto, type PhotoStage } from "@/lib/maintenance-follow-up";

const when = (value: string) => new Date(value).toLocaleString("en-GB", { timeZone: "Europe/London", day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
const stageLabel: Record<PhotoStage, string> = { before: "Before photos", after: "After photos" };

function AddPhotos({ stage, busy, onFiles }: { stage: PhotoStage; busy: boolean; onFiles: (files: File[]) => void }) {
  const id = useId();
  return <label htmlFor={id} className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-teal-800 focus-within:outline-2 focus-within:outline-teal-700 ${busy ? "pointer-events-none opacity-50" : ""}`}>
    <Camera size={16} aria-hidden />{busy ? "Uploading…" : `Add ${stage} photos`}
    <input id={id} type="file" multiple accept={photoTypes.join(",")} className="sr-only" disabled={busy}
      onChange={event => { onFiles(Array.from(event.target.files ?? [])); event.target.value = ""; }} />
  </label>;
}

/** Photos chosen while the issue is still being written; they upload when it is saved. */
export function PendingPhotos({ files, onChange, disabled }: { files: File[]; onChange: (files: File[]) => void; disabled?: boolean }) {
  const [error, setError] = useState("");
  return <section aria-label="Before photos" className="rounded-xl border border-slate-200 p-4">
    <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-sm font-semibold text-[#102c39]">Before photos</h3>
      <AddPhotos stage="before" busy={Boolean(disabled)} onFiles={added => {
        setError(added.map(photoProblem).filter(Boolean).join(" "));
        onChange([...files, ...added.filter(file => !photoProblem(file))]);
      }} /></div>
    {files.length ? <ul className="mt-3 divide-y divide-slate-200">{files.map((file, index) => <li key={`${file.name}-${index}`} className="flex items-center justify-between gap-3 py-1 text-sm">
      <div className="min-w-0 truncate">{file.name}</div>
      <button type="button" aria-label={`Remove ${file.name}`} disabled={disabled} className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-rose-700 hover:bg-rose-50" onClick={() => onChange(files.filter((_, i) => i !== index))}><Trash2 size={16} aria-hidden /></button>
    </li>)}</ul> : <div className="mt-2 text-sm text-slate-600">Show the problem before any work starts. They are saved with the issue.</div>}
    {error && <div role="alert" className="mt-2 text-sm text-rose-800">{error}</div>}
  </section>;
}

export function MaintenancePhotos({ recordId, canAdd, canRemoveAny }: { recordId: string; canAdd: boolean; canRemoveAny: boolean }) {
  const [photos, setPhotos] = useState<MaintenancePhoto[]>([]);
  const [user, setUser] = useState<string | null>(null);
  const [busy, setBusy] = useState<PhotoStage | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const [result, id] = await Promise.all([loadPhotos(recordId), currentUserId()]);
    setPhotos(result.photos); setUser(id);
    if (result.error) setError(result.error);
  }, [recordId]);
  useEffect(() => { void load(); }, [load]);

  async function add(stage: PhotoStage, files: File[]) {
    if (!files.length) return;
    setBusy(stage); setError("");
    const problems = await uploadPhotos(recordId, stage, files);
    await load();
    setError(problems.join(" ")); setBusy(null);
  }
  async function remove(photo: MaintenancePhoto) {
    if (!window.confirm(`Remove ${photo.file_name}?`)) return;
    setError("");
    const problem = await removePhoto(photo);
    await load();
    if (problem) setError(problem);
  }

  return <section aria-label="Photos" className="space-y-4 rounded-xl border border-slate-200 p-4">
    <div className="grid gap-6 md:grid-cols-2">{(["before", "after"] as const).map(stage => {
      const list = photos.filter(photo => photo.stage === stage);
      return <div key={stage}>
        <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="text-sm font-semibold text-[#102c39]">{stageLabel[stage]}{list.length ? ` (${list.length})` : ""}</h3>
          {canAdd && <AddPhotos stage={stage} busy={busy === stage} onFiles={files => void add(stage, files)} />}</div>
        {list.length ? <ul className="mt-3 grid grid-cols-2 gap-3">{list.map(photo => <li key={photo.id}>
          {photo.url
            ? <a href={photo.url} target="_blank" rel="noopener noreferrer" className="block overflow-hidden rounded-lg border border-slate-200"><img src={photo.url} alt={`${stage === "before" ? "Before" : "After"}: ${photo.file_name}`} className="aspect-[4/3] w-full object-cover" /></a>
            : <div className="flex aspect-[4/3] items-center justify-center rounded-lg border border-slate-200 p-2 text-center text-xs text-slate-600">{photo.file_name}</div>}
          <div className="mt-1 flex items-center justify-between gap-2 text-xs text-slate-600">{when(photo.created_at)}
            {(canRemoveAny || (canAdd && photo.uploaded_by === user)) && <button type="button" aria-label={`Remove ${photo.file_name}`} className="inline-flex size-10 shrink-0 items-center justify-center rounded-lg text-rose-700 hover:bg-rose-50" onClick={() => void remove(photo)}><Trash2 size={15} aria-hidden /></button>}</div>
        </li>)}</ul> : <div className="mt-2 text-sm text-slate-600">No {stage} photos yet.</div>}
      </div>;
    })}</div>
    {error && <div role="alert" className="text-sm text-rose-800">{error}</div>}
  </section>;
}

export function EscalationPanel({ recordId, escalations, canEscalate, canResolve, onChange }: {
  recordId: string; escalations: MaintenanceEscalation[]; canEscalate: boolean; canResolve: boolean;
  onChange: (escalations: MaintenanceEscalation[]) => void;
}) {
  const id = useId();
  const current = openEscalation(escalations);
  const past = escalations.filter(row => row.resolved_at);
  const [writing, setWriting] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit() {
    if (text.trim().length < 5) { setError(current ? "Describe how it was resolved." : "Explain why this issue is stuck."); return; }
    setBusy(true); setError(""); setMessage("");
    const result = current ? await resolveEscalation(current.id, text) : await escalateIssue(recordId, text);
    if (!result.escalation) { setError(result.error ?? "Could not save."); setBusy(false); return; }
    const saved = result.escalation;
    onChange(current ? escalations.map(row => row.id === saved.id ? saved : row) : [saved, ...escalations]);
    setText(""); setWriting(false);
    if (!current) {
      const notice = await notifyAdmin(recordId, saved.id);
      setMessage(notice.ok ? "Escalated. Admin has been emailed." : "Escalated. The email to admin could not be sent.");
    } else setMessage("Escalation resolved.");
    setBusy(false);
  }

  if (!current && !past.length && !canEscalate) return null;
  const mayWrite = current ? canResolve : canEscalate;
  return <section aria-label="Escalation" className="rounded-xl border border-slate-200 p-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-[#102c39]"><TriangleAlert size={16} aria-hidden />Escalation{current && <strong className="rounded-full bg-rose-100 px-2.5 py-1 text-xs text-rose-900">Escalated</strong>}</h3>
      {mayWrite && !writing && <button type="button" className="min-h-11 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-teal-800" onClick={() => { setWriting(true); setMessage(""); }}>{current ? "Resolve escalation" : "Escalate issue"}</button>}
    </div>
    {current && <div className="mt-3 text-sm"><div className="whitespace-pre-wrap text-[#102c39]">{current.reason}</div><div className="mt-1 text-xs text-slate-600">{[current.escalated_by_name, when(current.escalated_at)].filter(Boolean).join(" · ")}</div></div>}
    {!current && !writing && !past.length && <div className="mt-2 text-sm text-slate-600">Use this when the work is stalled and needs attention.</div>}
    {writing && <div className="mt-3">
      <label htmlFor={id} className="text-sm font-medium">{current ? "How was it resolved?" : "Why is it stuck?"}</label>
      <textarea id={id} rows={3} maxLength={2000} className={captureField} value={text} onChange={event => setText(event.target.value)} aria-invalid={Boolean(error) || undefined} aria-describedby={error ? `${id}-error` : undefined} />
      {error && <div id={`${id}-error`} role="alert" className="mt-1 text-sm text-red-800">{error}</div>}
      <div className="mt-3 flex flex-wrap justify-end gap-3">
        <button type="button" disabled={busy} className="min-h-11 rounded-xl border border-slate-300 px-4" onClick={() => { setWriting(false); setText(""); setError(""); }}>Cancel</button>
        <button type="button" disabled={busy} className="min-h-11 rounded-xl bg-teal-800 px-5 font-semibold text-white disabled:opacity-50" onClick={() => void submit()}>{busy ? "Saving…" : current ? "Save resolution" : "Send escalation"}</button>
      </div>
    </div>}
    {message && <div role="status" className="mt-3 text-sm text-slate-700">{message}</div>}
    {past.length > 0 && <details className="mt-3 border-t border-slate-200 pt-3"><summary className="cursor-pointer text-sm font-medium">Previous escalations ({past.length})</summary><ul className="mt-2 space-y-3 text-sm">{past.map(row => <li key={row.id}>
      <div className="text-[#102c39]">{row.reason}</div><div className="text-slate-600">{row.resolution}</div>
      <div className="text-xs text-slate-600">{[row.resolved_by_name, row.resolved_at ? when(row.resolved_at) : ""].filter(Boolean).join(" · ")}</div>
    </li>)}</ul></details>}
  </section>;
}
