"use client";

import { ArrowLeft, Check, ChevronDown, ExternalLink, Globe2, House, ImageIcon, ListChecks, UsersRound } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { MaintenanceSelectField } from "@/components/maintenance-select";
import { hrDate, hrFieldClass, londonToday } from "@/components/hr-register-controls";
import { HouseRegulator, HouseStatusBadge } from "@/components/house-status-badge";
import { ListEditor, PhotoManager, WebsiteStatusPill } from "@/components/home-website-parts";
import { saveHouse } from "@/app/config/houses/actions";
import { blankWebsiteHome, slugify, validateWebsiteHome, vacancyText, type WebsiteHomeForm } from "@/lib/website-homes";
import type { Home } from "@/lib/types";
import { supabase } from "../../../src/shims/supabase";

// One page per house (/homes/:id). Sections on the left, the form on the right.
// Details and managers are the director's; the website sections need the
// "Edit website pages" permission (settings.website).

type View = "details" | "page" | "offers" | "photos" | "vacancies";
type WebsiteRow = WebsiteHomeForm & { id: string; home_id: string; version: number };
type Person = { id: string; name: string };
type Membership = { user_id: string; active: boolean; homes: string[] };
type DetailsForm = { name: string; provision: Home["provision"] | ""; neighbourhood: string; address: string; total_beds: string; active: boolean };

const services = ["Supported Living", "Supported Accommodation", "Children's Home"] as const;
const sections: { value: View; label: string; hint: string; icon: typeof House; website: boolean }[] = [
  { value: "details", label: "Details", hint: "Name, service, address, managers", icon: House, website: false },
  { value: "page", label: "Website page", hint: "Address on the site, who it is for, map", icon: Globe2, website: true },
  { value: "offers", label: "What it offers", hint: "Key facts, rooms, nearby", icon: ListChecks, website: true },
  { value: "photos", label: "Photos", hint: "Order, descriptions, stock photos", icon: ImageIcon, website: true },
  { value: "vacancies", label: "Vacancies", hint: "Placements shown on the website", icon: UsersRound, website: true },
];

function detailsFor(home: Home | null): DetailsForm {
  return { name: home?.name ?? "", provision: home?.provision ?? "", neighbourhood: home?.neighbourhood ?? "", address: home?.address ?? "", total_beds: home?.total_beds == null ? "" : String(home.total_beds), active: home?.active ?? true };
}

function initialView(): View {
  const hash = typeof location === "undefined" ? "" : location.hash.slice(1);
  return sections.some(section => section.value === hash) ? hash as View : "details";
}

function Field({ label, error, hint, children, wide }: { label: string; error?: string; hint?: string; children: ReactNode; wide?: boolean }) {
  return <label className={`block text-sm font-medium text-[#102c39] ${wide ? "sm:col-span-2" : ""}`}>{label}{children}
    {hint && !error && <small className="mt-1 block text-xs font-normal text-slate-500">{hint}</small>}
    {error && <small className="mt-1 block text-sm font-normal text-rose-800">{error}</small>}
  </label>;
}

export function HomeEditor({ homeId, canEditDetails, canEditWebsite, canSeeWebsite }: { homeId: string | "new"; canEditDetails: boolean; canEditWebsite: boolean; canSeeWebsite: boolean }) {
  const router = useRouter();
  const creating = homeId === "new";
  const [home, setHome] = useState<Home | null>(null);
  const [website, setWebsite] = useState<WebsiteRow | undefined>();
  const [people, setPeople] = useState<Person[]>([]);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [assigned, setAssigned] = useState<string[]>([]);
  const [view, setView] = useState<View>(initialView);
  const [details, setDetails] = useState<DetailsForm>(detailsFor(null));
  const [web, setWeb] = useState<WebsiteHomeForm>(blankWebsiteHome(""));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(!creating);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [dirty, setDirty] = useState(false);

  const load = useCallback(async () => {
    if (creating) return;
    const [house, site, members, profiles] = await Promise.all([
      supabase.from("qa_homes").select("id,code,name,neighbourhood,address,provision,total_beds,active").eq("id", homeId).maybeSingle(),
      canSeeWebsite ? supabase.from("website_homes").select("*").eq("home_id", homeId).maybeSingle() : Promise.resolve({ data: null, error: null }),
      supabase.from("qa_members").select("user_id,display_name,active,qa_member_homes(home_id)"),
      canEditDetails ? supabase.from("profiles").select("id,display_name,role").eq("role", "manager").order("display_name") : Promise.resolve({ data: [], error: null }),
    ]);
    if (house.error || !house.data) { setError(house.error?.message ?? "This home is not available to you."); setLoading(false); return; }
    const row = house.data as Home;
    const list = ((members.data ?? []) as { user_id: string; display_name: string; active: boolean; qa_member_homes: { home_id: string }[] }[])
      .map(member => ({ user_id: member.user_id, name: member.display_name, active: member.active, homes: member.qa_member_homes.map(link => link.home_id) }));
    const candidates = new Map<string, string>();
    for (const profile of (profiles.data ?? []) as { id: string; display_name: string | null }[]) candidates.set(profile.id, profile.display_name || "Unnamed manager");
    for (const member of list) if (!candidates.has(member.user_id)) candidates.set(member.user_id, member.name);
    setHome(row);
    setDetails(detailsFor(row));
    setWebsite((site.data ?? undefined) as WebsiteRow | undefined);
    setWeb(site.data ? { ...(site.data as WebsiteRow) } : blankWebsiteHome(slugify(row.name.replace(/\s+house$/i, ""))));
    setMemberships(list.map(({ user_id, active, homes }) => ({ user_id, active, homes })));
    setAssigned(list.filter(member => member.active && member.homes.includes(row.id)).map(member => member.user_id));
    setPeople([...candidates].map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name)));
    setError(""); setDirty(false); setLoading(false);
  }, [homeId, creating, canSeeWebsite, canEditDetails]);
  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function go(next: View) {
    setView(next); setErrors({}); setNotice("");
    history.replaceState(null, "", `${location.pathname}#${next}`);
  }
  const setD = <K extends keyof DetailsForm>(key: K, value: DetailsForm[K]) => { setDetails(state => ({ ...state, [key]: value })); setNotice(""); setDirty(true); };
  const set = <K extends keyof WebsiteHomeForm>(key: K, value: WebsiteHomeForm[K]) => { setWeb(state => ({ ...state, [key]: value })); setNotice(""); setDirty(true); };

  const managerNames = useMemo(() => people.filter(person => assigned.includes(person.id)).map(person => person.name), [people, assigned]);

  async function saveDetails() {
    const next: Record<string, string> = {};
    if (details.name.trim().length < 2) next.name = "Enter the house name.";
    if (!details.provision) next.provision = "Choose the service.";
    if (creating && details.address.trim().length < 5) next.address = "Enter the full address.";
    if (details.total_beds && (!/^\d+$/.test(details.total_beds) || Number(details.total_beds) > 99)) next.total_beds = "Enter a whole number.";
    setErrors(next);
    if (Object.keys(next).length) return;
    const data = new FormData();
    if (home) data.set("id", home.id);
    data.set("name", details.name.trim()); data.set("provision", details.provision); data.set("neighbourhood", details.neighbourhood.trim());
    data.set("address", details.address.trim()); data.set("total_beds", details.total_beds); if (details.active) data.set("active", "on");
    setBusy(true); setError("");
    const result = await saveHouse(data);
    if (!result.ok) { setBusy(false); setError(result.message); return; }
    if (home) {
      // Managers: each person's home list is replaced, so only touch the people whose list changes.
      const before = new Set(memberships.filter(member => member.active && member.homes.includes(home.id)).map(member => member.user_id));
      const after = new Set(assigned);
      for (const person of people) {
        if (before.has(person.id) === after.has(person.id)) continue;
        const current = memberships.find(member => member.user_id === person.id);
        const homes = new Set(current?.active ? current.homes : []);
        if (after.has(person.id)) homes.add(home.id); else homes.delete(home.id);
        const { error: assignError } = await supabase.rpc("qa_assign_homes", { target_user: person.id, enabled: homes.size > 0, homes: [...homes] });
        if (assignError) { setBusy(false); setError(`${person.name}: ${assignError.message}`); await load(); return; }
      }
    }
    setBusy(false);
    if (creating) {
      const created = await supabase.from("qa_homes").select("id").eq("name", details.name.trim()).maybeSingle();
      router.replace(created.data ? `/homes/${created.data.id}` : "/homes");
      return;
    }
    await load();
    setNotice("Details saved.");
  }

  async function saveWebsite() {
    if (!home) return;
    const next = validateWebsiteHome(web);
    setErrors(next);
    if (Object.keys(next).length) { go(next.vacancies ? "vacancies" : "page"); setErrors(next); return; }
    const values = {
      slug: web.slug.trim(), published: web.published, sort_order: web.sort_order, location: web.location.trim(), area: web.location.split(",")[0].trim(),
      audience: web.audience.trim(), overview: web.overview.trim(), facts: web.facts, offers: web.offers, living: web.living, nearby: web.nearby,
      map_lat: web.map_lat, map_lon: web.map_lon, vacancies: web.vacancies, vacancies_updated_on: web.vacancies_updated_on || null,
    };
    setBusy(true); setError("");
    const result = website
      ? await supabase.from("website_homes").update({ ...values, version: website.version + 1 }).eq("id", website.id).eq("version", website.version).select().maybeSingle()
      : await supabase.from("website_homes").insert({ ...values, home_id: home.id }).select().maybeSingle();
    setBusy(false);
    if (result.error || !result.data) { setError(result.error?.code === "23505" ? "Another house already uses this web address." : result.error?.message ?? "This page changed. Reload and try again."); return; }
    setWebsite(result.data as WebsiteRow); setWeb({ ...(result.data as WebsiteRow) }); setDirty(false);
    setNotice(view === "vacancies" ? "Vacancies saved." : "Website page saved.");
  }

  const fieldError = (key: string) => errors[key];
  const websiteLocked = !canEditWebsite || busy;
  const visibleSections = sections.filter(section => !section.website || (!creating && canSeeWebsite));
  const active = sections.find(section => section.value === view) ?? sections[0];
  const save = view === "details" ? (canEditDetails ? saveDetails : null) : view === "photos" || !canEditWebsite ? null : saveWebsite;

  if (loading) return <div role="status" className="rounded-2xl border border-slate-200 bg-white p-6">Loading home…</div>;
  if (!creating && !home) return <div className="space-y-4"><Link href="/homes" className="inline-flex min-h-11 items-center gap-2 font-semibold text-teal-800"><ArrowLeft size={17} aria-hidden />All homes</Link><div role="alert" className="rounded-xl border border-rose-200 bg-white p-4 text-sm text-rose-800">{error}</div></div>;

  return <div className="space-y-6">
    <Link href="/homes" className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-teal-800 hover:underline"><ArrowLeft size={17} aria-hidden />All homes</Link>
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <h1 className="text-3xl font-semibold tracking-[-0.03em] text-[#102c39]">{creating ? "Add home" : home!.name}</h1>
        {home && <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-600">
          <strong className="font-semibold text-slate-700">{home.code}</strong>
          <div>{home.provision}<HouseRegulator provision={home.provision} /></div>
          <HouseStatusBadge active={home.active} />
          {canSeeWebsite && <WebsiteStatusPill row={website} />}
        </div>}
      </div>
      {website?.published && <a className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-sm font-semibold text-teal-800 hover:bg-slate-50" href={`https://pearlconnexions.vercel.app/homes/${website.slug}`} target="_blank" rel="noopener noreferrer">View on the website<ExternalLink size={15} aria-hidden /></a>}
    </header>

    <div className="grid items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)]">
      <nav aria-label="Home sections" className="lg:sticky lg:top-6">
        <ul className="flex flex-wrap gap-2 lg:flex-col lg:gap-1">
          {visibleSections.map(section => { const Icon = section.icon; const current = section.value === view; return <li key={section.value}>
            <button type="button" aria-current={current ? "page" : undefined} onClick={() => go(section.value)}
              className={`flex min-h-11 w-full items-center gap-3 rounded-xl border px-3 py-2 text-left text-sm transition-colors focus-visible:outline-2 focus-visible:outline-teal-700 ${current ? "border-[#102c39] bg-[#102c39] text-white" : "border-transparent text-[#102c39] hover:border-slate-200 hover:bg-white"}`}>
              <Icon size={18} aria-hidden className="shrink-0" />
              <div className="min-w-0"><div className="font-semibold">{section.label}</div><small className={`hidden text-xs lg:block ${current ? "text-white/75" : "text-slate-500"}`}>{section.hint}</small></div>
            </button>
          </li>; })}
        </ul>
      </nav>

      <section aria-labelledby="home-section-title" className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <header className="flex flex-wrap items-center justify-between gap-3 bg-[#102c39] px-6 py-4 text-white">
          <h2 id="home-section-title" className="text-lg font-semibold">{active.label}</h2>
          {view === "page" && <div className="flex items-center gap-2 text-sm text-white/80">Never the house number, postcode or full address.</div>}
        </header>

        <div className="space-y-6 p-6">
          {view === "details" && (canEditDetails ? <>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Name" error={fieldError("name")}><input className={hrFieldClass} value={details.name} maxLength={120} onChange={event => setD("name", event.target.value)} /></Field>
              <MaintenanceSelectField name="home-provision" label="Service" value={details.provision || "__none__"} options={[{ value: "__none__", label: "Choose a service" }, ...services.map(item => ({ value: item, label: item }))]} onChange={value => setD("provision", value === "__none__" ? "" : value as Home["provision"])} error={errors.provision} />
              <Field label="Street and area" hint="Helps the team tell the houses apart, e.g. Milne Park, New Addington."><input className={hrFieldClass} value={details.neighbourhood} maxLength={120} onChange={event => setD("neighbourhood", event.target.value)} /></Field>
              <Field label="Beds" error={fieldError("total_beds")}><input className={hrFieldClass} inputMode="numeric" value={details.total_beds} onChange={event => setD("total_beds", event.target.value)} /></Field>
              <Field label="Full address" hint="Internal only. Never shown on the website." error={fieldError("address")} wide><input className={hrFieldClass} value={details.address} maxLength={300} onChange={event => setD("address", event.target.value)} /></Field>
            </div>
            {!creating && <div className="grid gap-5 border-t border-slate-200 pt-6 sm:grid-cols-2">
              <div className="text-sm font-medium text-[#102c39]">Assigned managers
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button type="button" className={`${hrFieldClass} flex items-center justify-between gap-2 text-left`} disabled={busy}>
                      <div className="truncate">{managerNames.length ? managerNames.join(", ") : "No managers assigned"}</div>
                      <ChevronDown size={16} aria-hidden className="shrink-0" />
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="start" className="max-h-80 w-[var(--radix-dropdown-menu-trigger-width)] min-w-64 overflow-y-auto">
                    {people.map(person => <DropdownMenuCheckboxItem key={person.id} checked={assigned.includes(person.id)} onSelect={event => event.preventDefault()}
                      onCheckedChange={checked => { setAssigned(current => checked ? [...current, person.id] : current.filter(id => id !== person.id)); setNotice(""); setDirty(true); }}
                      className="min-h-10 px-3 text-sm">{person.name}</DropdownMenuCheckboxItem>)}
                    {!people.length && <div className="px-3 py-2 text-sm text-slate-600">No managers with a login yet.</div>}
                  </DropdownMenuContent>
                </DropdownMenu>
                <small className="mt-1 block text-xs font-normal text-slate-500">They see this home in Quality & Governance and its workbook tasks.</small>
              </div>
              <label className="flex min-h-11 items-center gap-3 self-center text-sm font-medium text-[#102c39]"><input type="checkbox" className="size-5 accent-teal-800" checked={details.active} onChange={event => setD("active", event.target.checked)} />Active home</label>
            </div>}
          </> : home && <dl className="grid gap-5 sm:grid-cols-2">{([["Service", home.provision], ["Street and area", home.neighbourhood ?? ""], ["Full address", home.address ?? ""], ["Beds", home.total_beds == null ? "" : String(home.total_beds)], ["Assigned managers", managerNames.join(", ") || "Unassigned"], ["Status", home.active ? "Active" : "Inactive"]] as const).map(([label, value]) =>
            <div key={label} className="border-b border-slate-200 pb-2"><dt className="text-xs font-semibold text-slate-500">{label}</dt><dd className="mt-1 text-sm font-medium text-[#102c39]">{value || "—"}</dd></div>)}</dl>)}

          {view === "page" && <>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Web address" error={fieldError("slug")}><div className="mt-1 flex items-center gap-1 text-sm text-slate-500">/homes/<input className={hrFieldClass + " mt-0"} value={web.slug} maxLength={60} disabled={websiteLocked} onChange={event => set("slug", slugify(event.target.value))} /></div></Field>
              <Field label="Area on the website" hint="Street and area are fine, e.g. New Addington, Croydon." error={fieldError("location")}><input className={hrFieldClass} value={web.location} maxLength={120} disabled={websiteLocked} onChange={event => set("location", event.target.value)} /></Field>
              <Field label="Who it is for" error={fieldError("audience")}><input className={hrFieldClass} placeholder="e.g. Women aged 18+" value={web.audience} maxLength={120} disabled={websiteLocked} onChange={event => set("audience", event.target.value)} /></Field>
              <Field label="Order on the website"><input type="number" min={0} max={999} className={hrFieldClass} value={web.sort_order} disabled={websiteLocked} onChange={event => set("sort_order", Number(event.target.value) || 0)} /></Field>
              <Field label="Overview" error={fieldError("overview")} wide><textarea className={hrFieldClass + " py-2"} rows={4} maxLength={600} value={web.overview} disabled={websiteLocked} onChange={event => set("overview", event.target.value)} /></Field>
            </div>
            <fieldset className="grid gap-5 border-t border-slate-200 pt-6 sm:grid-cols-2">
              <legend className="mb-3 text-sm font-semibold text-[#102c39]">Map</legend>
              <Field label="Latitude" error={fieldError("map")}><input type="number" step="0.001" className={hrFieldClass} placeholder="No map" value={web.map_lat ?? ""} disabled={websiteLocked} onChange={event => set("map_lat", event.target.value === "" ? null : Number(event.target.value))} /></Field>
              <Field label="Longitude" hint="The map shows a wide area around the point, never the house."><input type="number" step="0.001" className={hrFieldClass} placeholder="No map" value={web.map_lon ?? ""} disabled={websiteLocked} onChange={event => set("map_lon", event.target.value === "" ? null : Number(event.target.value))} /></Field>
            </fieldset>
            <label className="flex min-h-11 items-center gap-3 border-t border-slate-200 pt-6 text-sm font-medium text-[#102c39]"><input type="checkbox" className="size-5 accent-teal-800" checked={web.published} disabled={websiteLocked} onChange={event => set("published", event.target.checked)} />Published on the website</label>
          </>}

          {view === "offers" && <fieldset disabled={websiteLocked} className="space-y-5">
            <ListEditor name="facts" items={web.facts} withIcon withTitle onChange={items => set("facts", items)} />
            <ListEditor name="offers" items={web.offers} withIcon withTitle={false} onChange={items => set("offers", items)} />
            <ListEditor name="living" items={web.living} withIcon={false} withTitle onChange={items => set("living", items)} />
            <ListEditor name="nearby" items={web.nearby} withIcon withTitle onChange={items => set("nearby", items)} />
          </fieldset>}

          {view === "photos" && (website ? (canEditWebsite ? <PhotoManager websiteHomeId={website.id} /> : <div className="text-sm text-slate-600">Photos are managed by the director.</div>)
            : <div className="text-sm text-slate-600">Save the website page first, then add photos.</div>)}

          {view === "vacancies" && <>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Placement vacancies" hint="Leave empty to hide them." error={fieldError("vacancies")}><input type="number" min={0} max={50} className={hrFieldClass} placeholder="Not shown" value={web.vacancies ?? ""} disabled={websiteLocked} onChange={event => { const value = event.target.value === "" ? null : Math.max(0, Number(event.target.value)); setWeb(state => ({ ...state, vacancies: value, vacancies_updated_on: londonToday() })); setNotice(""); setDirty(true); }} /></Field>
              <Field label="Last updated" hint="Update it at least once a month."><input type="date" className={hrFieldClass} value={web.vacancies_updated_on ?? ""} disabled={websiteLocked} onChange={event => set("vacancies_updated_on", event.target.value || null)} /></Field>
            </div>
            <div className="rounded-xl border border-slate-200 px-4 py-3 text-sm text-slate-700">On the website: <strong className={web.vacancies && web.vacancies > 0 ? "text-[#008000]" : "text-slate-600"}>{vacancyText(web.vacancies)}</strong>{web.vacancies_updated_on ? ` · updated ${hrDate(web.vacancies_updated_on)}` : ""}</div>
          </>}
        </div>

        {(save || error || notice) && <footer className="flex flex-wrap items-center justify-end gap-3 border-t border-slate-200 px-6 py-4">
          {error && <div role="alert" className="mr-auto text-sm text-rose-800">{error}</div>}
          {notice && !error && <div role="status" className="mr-auto flex items-center gap-2 text-sm font-medium text-emerald-800"><Check size={16} aria-hidden />{notice}</div>}
          {save && <button type="button" className="min-h-11 rounded-xl bg-teal-800 px-5 font-semibold text-white disabled:opacity-50" disabled={busy} onClick={() => void save()}>{busy ? "Saving…" : view === "details" ? (creating ? "Add home" : "Save details") : view === "vacancies" ? "Save vacancies" : "Save website page"}</button>}
        </footer>}
      </section>
    </div>
  </div>;
}
