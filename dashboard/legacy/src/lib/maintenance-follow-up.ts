import { supabase } from "../../../src/shims/supabase";
import { privateCall } from "../../../src/shims/private-call";

// Before and after photos, escalation and the admin email for a maintenance issue.

export type MaintenanceEscalation = {
  id: string; record_id: string; reason: string; escalated_by_name: string; escalated_at: string;
  resolution: string; resolved_by_name: string; resolved_at: string | null;
};
export type PhotoStage = "before" | "after";
export type MaintenancePhoto = { id: string; file_name: string; storage_path: string; uploaded_by: string | null; created_at: string; stage: PhotoStage; url?: string };

export const photoTypes = ["image/jpeg", "image/png", "image/webp"];
export const maxPhotoBytes = 20 * 1024 * 1024;

export function openEscalation(rows: MaintenanceEscalation[] | undefined) {
  return rows?.find(row => !row.resolved_at);
}

/** Explains why a file cannot be used as a photo, or returns an empty string. */
export function photoProblem(file: Pick<File, "name" | "type" | "size">) {
  if (!photoTypes.includes(file.type)) return `${file.name}: use a JPG, PNG or WebP photo.`;
  if (file.size > maxPhotoBytes) return `${file.name} is larger than 20 MB.`;
  return "";
}

export async function loadPhotos(recordId: string): Promise<{ photos: MaintenancePhoto[]; error: string }> {
  const { data, error } = await supabase.from("record_attachments").select("id,entity,file_name,storage_path,uploaded_by,created_at")
    .in("entity", ["maintenance_before", "maintenance_after"]).eq("entity_id", recordId).order("created_at");
  if (error) return { photos: [], error: error.message };
  const rows = (data ?? []) as (Omit<MaintenancePhoto, "stage"> & { entity: string })[];
  if (!rows.length) return { photos: [], error: "" };
  const signed = await supabase.storage.from("attachments").createSignedUrls(rows.map(row => row.storage_path), 3600);
  const urls = new Map((signed.data ?? []).map(item => [item.path, item.signedUrl]));
  return { photos: rows.map(row => ({ ...row, stage: row.entity === "maintenance_after" ? "after" : "before", url: urls.get(row.storage_path) ?? undefined })), error: signed.error?.message ?? "" };
}

/** Uploads photos one by one; returns a message for each one that could not be saved. */
export async function uploadPhotos(recordId: string, stage: PhotoStage, files: File[]) {
  const problems: string[] = [];
  for (const file of files) {
    const problem = photoProblem(file);
    if (problem) { problems.push(problem); continue; }
    const entity = `maintenance_${stage}`;
    const name = file.name.normalize("NFKD").replace(/[^\w.-]+/g, "_").slice(-120) || "photo";
    const path = `${entity}/${recordId}/${crypto.randomUUID()}-${name}`;
    const stored = await supabase.storage.from("attachments").upload(path, file, { contentType: file.type });
    if (stored.error) { problems.push(`${file.name}: ${stored.error.message}`); continue; }
    const saved = await supabase.from("record_attachments").insert({ entity, entity_id: recordId, storage_path: path, file_name: file.name.slice(0, 255), content_type: file.type, size_bytes: file.size });
    if (saved.error) { await supabase.storage.from("attachments").remove([path]); problems.push(`${file.name}: ${saved.error.message}`); }
  }
  return problems;
}

export async function removePhoto(photo: MaintenancePhoto) {
  const removed = await supabase.from("record_attachments").delete().eq("id", photo.id).select("id").maybeSingle();
  if (removed.error || !removed.data) return removed.error?.message ?? "You cannot remove this photo.";
  await supabase.storage.from("attachments").remove([photo.storage_path]);
  return "";
}

export async function currentUserId() {
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

/** Emails admin about a new issue, or an escalation. Saving never depends on this email. */
export async function notifyAdmin(recordId: string, escalationId?: string) {
  const form = new FormData();
  form.set("record_id", recordId);
  if (escalationId) form.set("escalation_id", escalationId);
  return privateCall("notify-maintenance", form);
}

export async function escalateIssue(recordId: string, reason: string) {
  const { data, error } = await supabase.from("maintenance_escalations").insert({ record_id: recordId, reason: reason.trim() }).select().single();
  if (error) return { error: error.code === "23505" ? "This issue is already escalated." : error.message };
  return { escalation: data as MaintenanceEscalation };
}

export async function resolveEscalation(id: string, resolution: string) {
  const { data, error } = await supabase.from("maintenance_escalations").update({ resolution: resolution.trim() }).eq("id", id).select().maybeSingle();
  if (error || !data) return { error: error?.message ?? "You cannot resolve this escalation." };
  return { escalation: data as MaintenanceEscalation };
}
