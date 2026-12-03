"use client";

// Website page editors used inside the Homes dialog: list rows (facts, offers,
// living, nearby) and photos in the public "website-media" bucket.

import { ArrowDown, ArrowUp, ImagePlus, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useId, useState } from "react";
import { MaintenanceSelectField } from "@/components/maintenance-select";
import { hrFieldClass } from "@/components/hr-register-controls";
import { supabase } from "../../../src/shims/supabase";
import { iconKeys, websiteMediaUrl, type WebsitePhoto, type WebsiteListItem } from "@/lib/website-homes";

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const listLabels = { facts: "Key facts", offers: "What this home offers", living: "Living at the home", nearby: "Nearby" } as const;
export type ListKey = keyof typeof listLabels;

function safeName(name: string) {
  return name.normalize("NFKD").replace(/[^\w.-]+/g, "_").slice(-100) || "photo";
}

export function WebsiteStatusPill({ row }: { row?: { published: boolean } }) {
  const [label, tone] = !row ? ["Not set up", "bg-slate-100 text-slate-700"] : row.published ? ["Published", "bg-emerald-100 text-emerald-900"] : ["Draft", "bg-amber-100 text-amber-900"];
  return <strong className={`inline-block rounded-full px-2.5 py-1 text-xs ${tone}`}>{label}</strong>;
}

/** Edits one list (facts, offers, living, nearby) as rows of icon, title and text. */
export function ListEditor({ name, items, withIcon, withTitle, onChange }: {
  name: ListKey; items: WebsiteListItem[]; withIcon: boolean; withTitle: boolean; onChange: (items: WebsiteListItem[]) => void;
}) {
  const update = (index: number, patch: Partial<WebsiteListItem>) => onChange(items.map((item, i) => i === index ? { ...item, ...patch } : item));
  return <fieldset className="space-y-3 rounded-xl border border-slate-200 p-4">
    <legend className="px-1 text-sm font-semibold text-[#102c39]">{listLabels[name]}</legend>
    {items.map((item, index) => <div key={index} className="grid gap-3 border-b border-slate-100 pb-3 sm:grid-cols-[10rem_1fr_auto] lg:grid-cols-[10rem_1fr_1fr_auto]">
      {withIcon ? <MaintenanceSelectField name={`${name}-icon-${index}`} label="Icon" value={item.icon ?? "home"} options={iconKeys} onChange={value => update(index, { icon: value })} /> : <div className="hidden sm:block" />}
      {withTitle ? <label className="text-sm font-medium">Title<input className={hrFieldClass} maxLength={80} value={item.title ?? ""} onChange={event => update(index, { title: event.target.value })} /></label> : null}
      <label className="text-sm font-medium">{withTitle ? "Text" : "Label"}<input className={hrFieldClass} maxLength={240} value={(withTitle ? item.text : item.label) ?? ""} onChange={event => update(index, withTitle ? { text: event.target.value } : { label: event.target.value })} /></label>
      <button type="button" aria-label={`Remove item ${index + 1}`} className="inline-flex size-11 items-center justify-center self-end rounded-xl text-rose-700 hover:bg-rose-50" onClick={() => onChange(items.filter((_, i) => i !== index))}><Trash2 size={17} aria-hidden /></button>
    </div>)}
    <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-teal-800" onClick={() => onChange([...items, withTitle ? { icon: withIcon ? "home" : undefined, title: "", text: "" } : { icon: "home", label: "" }])}><Plus size={16} aria-hidden />Add item</button>
  </fieldset>;
}

/** Photos for one house page: upload to the public "website-media" bucket, order, alt text, remove. */
export function PhotoManager({ websiteHomeId }: { websiteHomeId: string }) {
  const inputId = useId();
  const [photos, setPhotos] = useState<WebsitePhoto[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    const { data, error: loadError } = await supabase.from("website_home_photos").select("id,storage_path,alt,illustrative,sort_order").eq("website_home_id", websiteHomeId).order("sort_order").order("created_at");
    if (loadError) setError(loadError.message); else setPhotos((data ?? []) as WebsitePhoto[]);
  }, [websiteHomeId]);
  useEffect(() => { void load(); }, [load]);

  async function upload(list: FileList | null) {
    if (!list?.length) return;
    setBusy(true); setError("");
    let order = (photos.at(-1)?.sort_order ?? 0) + 10;
    for (const file of Array.from(list)) {
      if (!/^image\/(jpeg|png|webp)$/.test(file.type)) { setError(`${file.name} is not a JPG, PNG or WebP image.`); continue; }
      if (file.size > MAX_PHOTO_BYTES) { setError(`${file.name} is larger than 5 MB.`); continue; }
      const path = `${websiteHomeId}/${crypto.randomUUID()}-${safeName(file.name)}`;
      const stored = await supabase.storage.from("website-media").upload(path, file, { contentType: file.type });
      if (stored.error) { setError(stored.error.message); continue; }
      const alt = file.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ").trim();
      const saved = await supabase.from("website_home_photos").insert({ website_home_id: websiteHomeId, storage_path: path, alt: alt.length >= 3 ? alt : "Photo of the home", sort_order: order });
      if (saved.error) { await supabase.storage.from("website-media").remove([path]); setError(saved.error.message); }
      order += 10;
    }
    setBusy(false);
    await load();
  }
  async function patch(photo: WebsitePhoto, values: Partial<WebsitePhoto>) {
    const result = await supabase.from("website_home_photos").update(values).eq("id", photo.id);
    if (result.error) setError(result.error.message); else await load();
  }
  async function move(index: number, step: -1 | 1) {
    const other = photos[index + step]; const photo = photos[index];
    if (!other) return;
    setBusy(true);
    await supabase.from("website_home_photos").update({ sort_order: other.sort_order }).eq("id", photo.id);
    await supabase.from("website_home_photos").update({ sort_order: photo.sort_order === other.sort_order ? other.sort_order + step : photo.sort_order }).eq("id", other.id);
    setBusy(false);
    await load();
  }
  async function remove(photo: WebsitePhoto) {
    if (!window.confirm("Remove this photo from the website?")) return;
    setBusy(true);
    const removed = await supabase.from("website_home_photos").delete().eq("id", photo.id);
    if (!removed.error && !photo.storage_path.startsWith("/")) await supabase.storage.from("website-media").remove([photo.storage_path]);
    setBusy(false);
    if (removed.error) setError(removed.error.message);
    await load();
  }

  return <section aria-label="Photos" className="space-y-3 rounded-xl border border-slate-200 p-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h3 className="text-sm font-semibold text-[#102c39]">Photos ({photos.length})</h3>
      <label htmlFor={inputId} className={`inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-teal-800 ${busy ? "pointer-events-none opacity-50" : ""}`}>
        <ImagePlus size={16} aria-hidden />{busy ? "Working…" : "Add photos"}
        <input id={inputId} type="file" accept="image/jpeg,image/png,image/webp" multiple className="sr-only" disabled={busy} onChange={event => { void upload(event.target.files); event.target.value = ""; }} />
      </label>
    </div>
    <div className="text-sm text-slate-600">The first photo is the large one and the card photo. Never upload the front of a house, its door or its street.</div>
    <ul className="grid gap-3 sm:grid-cols-2">{photos.map((photo, index) => <li key={photo.id} className="grid grid-cols-[6rem_1fr] gap-3 rounded-xl border border-slate-200 p-3">
      <img src={websiteMediaUrl(photo.storage_path)} alt="" className="h-20 w-24 rounded-lg object-cover" />
      <div className="min-w-0 space-y-2">
        <label className="block text-xs font-semibold text-slate-600">Description (alt text)<input className={hrFieldClass} defaultValue={photo.alt} maxLength={200} onBlur={event => { const alt = event.target.value.trim(); if (alt.length >= 3 && alt !== photo.alt) void patch(photo, { alt }); }} /></label>
        <div className="flex flex-wrap items-center gap-1">
          <label className="mr-auto flex min-h-10 items-center gap-2 text-xs font-medium"><input type="checkbox" className="size-4 accent-teal-800" checked={photo.illustrative} onChange={event => void patch(photo, { illustrative: event.target.checked })} />Stock photo</label>
          <button type="button" aria-label="Move photo earlier" disabled={busy || index === 0} className="inline-flex size-10 items-center justify-center rounded-lg disabled:opacity-30" onClick={() => void move(index, -1)}><ArrowUp size={16} aria-hidden /></button>
          <button type="button" aria-label="Move photo later" disabled={busy || index === photos.length - 1} className="inline-flex size-10 items-center justify-center rounded-lg disabled:opacity-30" onClick={() => void move(index, 1)}><ArrowDown size={16} aria-hidden /></button>
          <button type="button" aria-label="Remove photo" disabled={busy} className="inline-flex size-10 items-center justify-center rounded-lg text-rose-700 hover:bg-rose-50" onClick={() => void remove(photo)}><Trash2 size={16} aria-hidden /></button>
        </div>
      </div>
    </li>)}</ul>
    {error && <div role="alert" className="text-sm text-rose-800">{error}</div>}
  </section>;
}
