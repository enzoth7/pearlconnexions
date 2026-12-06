import Link from "next/link";
import type { ReactNode } from "react";
import type { ConfigPerson } from "@/lib/config-directory";

function ConfigTabs({ view, selectedKey = "" }: { view: "users" | "permissions"; selectedKey?: string }) {
  const selectedQuery = selectedKey && selectedKey !== "new" ? `?user=${encodeURIComponent(selectedKey)}` : "";
  const tabs = [
    { label: "Users", href: selectedKey === "new" ? "/config/users?user=new" : `/config/users${selectedQuery}`, key: "users" },
    { label: "Permissions", href: `/config/permissions${selectedQuery}`, key: "permissions" },
  ] as const;
  return <nav aria-label="Users and permissions tabs" className="inline-flex max-w-full overflow-x-auto rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
    {tabs.map(tab => <Link key={tab.key} href={tab.href} aria-current={view === tab.key ? "page" : undefined}
      className={`min-w-28 rounded-lg px-5 py-2.5 text-center text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 ${view === tab.key ? "bg-slate-950 text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"}`}>
      {tab.label}
    </Link>)}
  </nav>;
}

// House and deputy managers are listed first, under their own heading; everyone else follows.
export function isHouseLevel(person: ConfigPerson) {
  const title = person.manager?.role_title ?? "";
  return /\b(house|deputy)\b/i.test(title) || Boolean(person.user?.qaMemberId && !person.manager);
}

export function peopleGroups(people: ConfigPerson[]) {
  const groups = [
    { id: "house", title: "Deputy & house managers", people: people.filter(isHouseLevel) },
    { id: "team", title: "Management team", people: people.filter(person => !isHouseLevel(person)) },
  ];
  return groups.filter(group => group.people.length > 0);
}

export function ConfigPeopleFrame({ people, selectedKey, view, canAddUser = true, children }: {
  people: ConfigPerson[];
  selectedKey: string;
  view: "users" | "permissions";
  canAddUser?: boolean;
  children: ReactNode;
}) {
  return <div className="space-y-7">
    <header>
      <h1 className="text-4xl font-semibold tracking-[-0.045em] text-slate-950">Users & permissions</h1>
      <div className="mt-2 max-w-2xl text-sm text-slate-600">Select a person to manage their account and access.</div>
    </header>
    <ConfigTabs view={view} selectedKey={selectedKey} />
    <div className="grid min-w-0 gap-7 lg:grid-cols-[minmax(12rem,15.5rem)_minmax(0,1fr)]">
      <aside className="min-w-0 lg:border-r lg:border-slate-200 lg:pr-5">
        <nav aria-label="People" className="space-y-5">
          {peopleGroups(people).map(group => <section key={group.title} aria-labelledby={`people-${group.id}`}>
            <h2 id={`people-${group.id}`} className="mb-2 px-1 text-sm font-semibold text-[#102c39]">{group.title}</h2>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
              {group.people.map(person => <Link key={person.key} href={`/config/${view}?user=${encodeURIComponent(person.key)}`}
                aria-current={selectedKey === person.key ? "true" : undefined}
                className={`min-w-0 rounded-xl px-4 py-3 text-left transition-colors ${selectedKey === person.key ? "bg-[#e1eee9] text-[#164f48]" : "bg-white text-slate-700 hover:bg-slate-100"}`}>
                <strong className="block truncate text-sm">{person.name}</strong>
                <small className="mt-1 block truncate text-xs opacity-75">{person.email || (person.manager ? "No login" : person.role)}</small>
              </Link>)}
            </div>
          </section>)}
        </nav>
        {view === "users" && canAddUser && <Link href="/config/users?user=new" aria-current={selectedKey === "new" ? "true" : undefined}
          className={`mt-3 flex min-h-11 items-center justify-center rounded-xl px-4 text-sm font-semibold transition-colors ${selectedKey === "new" ? "bg-teal-800 text-white" : "border border-teal-700 bg-white text-teal-800 hover:bg-teal-50"}`}>
          Add user
        </Link>}
      </aside>
      <div className="min-w-0">{children}</div>
    </div>
  </div>;
}
