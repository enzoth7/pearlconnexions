"use client";

import { ChevronRight, Plus } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { HouseRegulator, HouseStatusBadge } from "@/components/house-status-badge";
import { WebsiteStatusPill } from "@/components/home-website-parts";
import type { Home } from "@/lib/types";
import { supabase } from "../../../src/shims/supabase";

// Every house in one place (27/11/2026). Each row opens the house's own page,
// /homes/:id, where details, the website page, photos and vacancies are edited.

type HomeRow = Home & { managers: string[] };

export function HomesWorkspace({ canAddHomes, canSeeWebsite }: { canAddHomes: boolean; canSeeWebsite: boolean }) {
  const router = useRouter();
  const [homes, setHomes] = useState<HomeRow[]>([]);
  const [websites, setWebsites] = useState<{ home_id: string; published: boolean }[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const [houses, members, website] = await Promise.all([
      supabase.from("qa_homes").select("id,code,name,neighbourhood,address,provision,total_beds,active").order("name"),
      supabase.from("qa_members").select("display_name,qa_member_homes(home_id)").eq("active", true),
      canSeeWebsite ? supabase.from("website_homes").select("home_id,published") : Promise.resolve({ data: [], error: null }),
    ]);
    const people = (members.data ?? []) as { display_name: string; qa_member_homes: { home_id: string }[] }[];
    setHomes(((houses.data ?? []) as Home[]).map(home => ({ ...home, managers: people.filter(person => person.qa_member_homes.some(link => link.home_id === home.id)).map(person => person.display_name) })));
    setWebsites((website.data ?? []) as { home_id: string; published: boolean }[]);
    setError(houses.error?.message ?? website.error?.message ?? "");
    setLoading(false);
  }, [canSeeWebsite]);
  useEffect(() => { void load(); }, [load]);

  return <div className="space-y-6">
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div><h1 className="text-3xl font-semibold text-[#102c39]">Homes</h1><div className="mt-2 text-sm text-slate-600">Every house in one place: its details, its page on the website, photos and vacancies.</div></div>
      {canAddHomes && <Link href="/homes/new" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-teal-800 px-5 font-semibold text-white hover:bg-teal-900"><Plus size={18} aria-hidden />Add home</Link>}
    </header>
    {error && <div role="alert" className="rounded-xl border border-rose-200 bg-white p-4 text-sm text-rose-800">{error}</div>}
    {loading ? <div role="status" className="rounded-2xl border border-slate-200 bg-white p-6">Loading homes…</div> : <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      <table className="w-full table-fixed border-collapse text-left text-sm"><caption className="sr-only">Homes. Choose a home to open its page.</caption>
        <thead className="bg-[#102c39] text-white"><tr>
          <th scope="col" className="px-4 py-3 font-semibold">Home</th>
          <th scope="col" className="hidden px-4 py-3 font-semibold sm:table-cell">Service</th>
          <th scope="col" className="hidden px-4 py-3 font-semibold lg:table-cell">Street and area</th>
          <th scope="col" className="hidden px-4 py-3 font-semibold lg:table-cell">Address</th>
          <th scope="col" className="hidden w-20 px-4 py-3 font-semibold xl:table-cell">Beds</th>
          <th scope="col" className="hidden px-4 py-3 font-semibold xl:table-cell">Managers</th>
          {canSeeWebsite && <th scope="col" className="hidden px-4 py-3 font-semibold md:table-cell">Website</th>}
          <th scope="col" className="w-28 px-4 py-3 font-semibold">Status</th>
          <th scope="col" className="w-12 px-2 py-3"><div className="sr-only">Open</div></th>
        </tr></thead>
        <tbody className="divide-y divide-slate-200">{homes.map(home => <tr key={home.id} className="cursor-pointer hover:bg-slate-50" onClick={() => router.push(`/homes/${home.id}`)}>
          <td className="px-4 py-3"><Link href={`/homes/${home.id}`} className="font-semibold text-[#102c39] underline-offset-4 hover:underline" onClick={event => event.stopPropagation()}>{home.name}</Link><small className="block text-xs text-slate-500">{home.code}</small></td>
          <td className="hidden px-4 py-3 text-slate-700 sm:table-cell">{home.provision}<HouseRegulator provision={home.provision} /></td>
          <td className="hidden break-words px-4 py-3 text-slate-700 lg:table-cell">{home.neighbourhood || "—"}</td>
          <td className="hidden break-words px-4 py-3 text-slate-700 lg:table-cell">{home.address || <small className="text-sm text-slate-500">Not set</small>}</td>
          <td className="hidden px-4 py-3 text-slate-700 xl:table-cell">{home.total_beds ?? "—"}</td>
          <td className="hidden break-words px-4 py-3 text-slate-700 xl:table-cell">{home.managers.join(", ") || "Unassigned"}</td>
          {canSeeWebsite && <td className="hidden px-4 py-3 md:table-cell"><WebsiteStatusPill row={websites.find(row => row.home_id === home.id)} /></td>}
          <td className="px-4 py-3"><HouseStatusBadge active={home.active} /></td>
          <td className="px-2 py-3 text-slate-400"><ChevronRight size={18} aria-hidden /></td>
        </tr>)}</tbody>
      </table>
      {!homes.length && <div className="p-8 text-center text-sm text-slate-600">No homes are assigned to you yet.</div>}
    </div>}
  </div>;
}
