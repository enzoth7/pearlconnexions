"use client";

import { Download, Mail, Phone } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "../../../src/shims/supabase";

type Application = {
  id: string; email: string; phone: string; area: string; hours_preference: string; start_when: string;
  right_to_work: string; dbs_update_service: string; driving_licence: string; experience: string;
  qualifications: string; motivation: string; cv_path: string | null; cv_name: string | null; created_at: string;
};

/** Online application sent from the website Careers page, shown inside a candidate's details. */
export function CandidateApplication({ candidateId }: { candidateId: string }) {
  const [application, setApplication] = useState<Application | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void supabase.from("hr_job_applications").select("*").eq("candidate_id", candidateId).maybeSingle().then(({ data, error: loadError }) => {
      if (!active) return;
      if (loadError) setError(loadError.message);
      setApplication((data ?? null) as Application | null);
    });
    return () => { active = false; };
  }, [candidateId]);

  async function openCv() {
    if (!application?.cv_path) return;
    const { data, error: urlError } = await supabase.storage.from("job-applications").createSignedUrl(application.cv_path, 300);
    if (urlError || !data) { setError(urlError?.message ?? "Could not open the CV."); return; }
    window.open(data.signedUrl, "_blank", "noopener");
  }

  if (error) return <div role="alert" className="text-sm text-rose-800">{error}</div>;
  if (!application) return null;
  const sent = new Date(application.created_at).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", timeZone: "Europe/London" });
  return <section aria-label="Online application" className="space-y-4 rounded-xl border border-slate-200 p-4">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h3 className="text-sm font-semibold text-[#102c39]">Online application · {sent}</h3>
      {application.cv_path && <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 px-4 text-sm font-semibold text-teal-800" onClick={() => void openCv()}><Download size={16} aria-hidden />{application.cv_name ?? "Download CV"}</button>}
    </div>
    <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
      <a className="inline-flex min-h-11 items-center gap-2 font-medium text-teal-800 underline" href={`mailto:${application.email}`}><Mail size={15} aria-hidden />{application.email}</a>
      <a className="inline-flex min-h-11 items-center gap-2 font-medium text-teal-800 underline" href={`tel:${application.phone.replace(/\s+/g, "")}`}><Phone size={15} aria-hidden />{application.phone}</a>
    </div>
    <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{([
      ["Area", application.area || "—"], ["Hours wanted", application.hours_preference], ["Could start", application.start_when || "—"],
      ["Right to work in the UK", application.right_to_work], ["DBS Update Service", application.dbs_update_service], ["Driving licence", application.driving_licence],
    ] as const).map(([label, value]) => <div key={label} className="border-b border-slate-200 pb-2"><dt className="text-xs font-semibold text-slate-500">{label}</dt><dd className="mt-1 text-sm font-medium text-[#102c39]">{value}</dd></div>)}</dl>
    {([["Experience", application.experience], ["Qualifications", application.qualifications], ["Why Pearl Connexions", application.motivation]] as const).filter(([, value]) => value).map(([label, value]) =>
      <div key={label}><h4 className="text-xs font-semibold text-slate-500">{label}</h4><div className="mt-1 whitespace-pre-wrap text-sm text-[#102c39]">{value}</div></div>)}
  </section>;
}
