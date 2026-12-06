// Activates dashboard logins for managers who have none and gives each one the
// access proposed in assets/2-actual/dashboard/accesos-managers.md.
//
//   node scripts/activate-managers.mjs            preview only, changes nothing
//   node scripts/activate-managers.mjs --apply    creates logins and grants access
//
// The temporary password is typed when asked (or set in PEARL_TEMP_PASSWORD).
// It is never written to this file. Access is only ever added: existing
// sections, Finance and permissions are kept.
import { createRequire } from "node:module";
import fs from "node:fs";
import readline from "node:readline";

const require = createRequire(new URL("../package.json", import.meta.url));
const { createClient } = require("@supabase/supabase-js");

const apply = process.argv.includes("--apply");
const envFile = new URL("../.env.server.local", import.meta.url);
const env = Object.fromEntries(fs.readFileSync(envFile, "utf8").split(/\r?\n/)
  .filter(line => line.includes("=") && !line.trim().startsWith("#"))
  .map(line => { const i = line.indexOf("="); return [line.slice(0, i).trim(), line.slice(i + 1).trim().replace(/^["']|["']$/g, "")]; }));
const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SECRET_KEY, { auth: { persistSession: false } });

const WORKBOOK = ["workbook.overview", "workbook.calendar", "workbook.actions", "workbook.reviews", "workbook.archive"];
const QA_ALL = ["qa.overview", "qa.monthly_reports", "qa.audits", "qa.incidents", "qa.follow_up", "qa.recurrences", "qa.risks", "qa.reviews"];
const QA_HOME = ["qa.monthly_reports", "qa.incidents", "qa.follow_up", "qa.risks"];
const MAINT_ALL = ["maintenance.overview", "maintenance.issues", "maintenance.checks", "maintenance.historical"];
const HR_ALL = ["hr.overview", "hr.employees", "hr.coverage", "hr.recruitment", "hr.vacancies"];
const COMMON = ["team.organisation_chart", "links.quick_links"];
const WB_PERMS = { can_add_actions: true, can_edit_actions: true, can_assign_support: true, can_sign_off_actions: true };

// Who gets what. `homes`: "supported-living", "all", "own" or none.
const PRESETS = [
  { match: "zulaikha", flags: { workbook: true, qa: true, maintenance: true }, sections: [...WORKBOOK, ...QA_ALL, ...MAINT_ALL, "homes.register", "settings.houses", ...COMMON], perms: { ...WB_PERMS, can_reassign_actions: true }, homes: "supported-living" },
  { match: "renee", flags: { workbook: true, qa: true }, sections: [...WORKBOOK, "qa.overview", "qa.monthly_reports", "qa.reviews", "homes.register", "settings.houses", "settings.website", "messages.enquiries", ...COMMON], perms: WB_PERMS, homes: "all" },
  { match: "simmone", flags: { workbook: true, hr: true }, sections: [...WORKBOOK, ...HR_ALL, "messages.feedback", ...COMMON], perms: WB_PERMS },
  { match: "ruben", flags: { workbook: true }, sections: [...WORKBOOK, ...COMMON], perms: WB_PERMS },
  { match: "mike wright", flags: { workbook: true }, sections: [...WORKBOOK, ...COMMON], perms: WB_PERMS },
  { match: "joseph maye", flags: { maintenance: true, can_manage_maintenance: true }, sections: [...MAINT_ALL, "homes.register", "settings.houses", "team.organisation_chart"] },
  ...[["chris frimpong", "Garnet"], ["caiden forde", "Hematite"], ["joba adigun", "Onyx"], ["naa mills", "Ruby"], ["cham joof", "Sapphire"]].map(([match, home]) => (
    { match, flags: { workbook: true, qa: true, maintenance: true }, sections: ["workbook.overview", "workbook.calendar", "workbook.actions", ...QA_HOME, "maintenance.overview", "maintenance.issues", "maintenance.historical", "homes.register", "links.quick_links"], perms: { can_add_actions: true, can_edit_actions: true, can_sign_off_actions: true }, homes: "own", home })),
];
const SKIP = ["richard ayodele"]; // pending removal (meeting of 27/11)

const norm = value => String(value ?? "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").trim();
const presetFor = name => PRESETS.find(preset => norm(name).includes(preset.match));

async function askPassword() {
  if (env.PEARL_TEMP_PASSWORD || process.env.PEARL_TEMP_PASSWORD) return process.env.PEARL_TEMP_PASSWORD || env.PEARL_TEMP_PASSWORD;
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  rl._writeToOutput = text => { if (!rl.muted) rl.output.write(text); };
  return new Promise(resolve => { rl.question("Temporary password for the new logins (min. 8 characters): ", answer => { rl.close(); process.stdout.write("\n"); resolve(answer.trim()); }); rl.muted = true; });
}

const fail = message => { console.error(`\n✗ ${message}`); process.exit(1); };
const check = (result, what) => { if (result.error) fail(`${what}: ${result.error.message}`); return result.data; };

const managers = check(await db.from("managers").select("*"), "Reading managers");
const profiles = check(await db.from("profiles").select("id,role,manager_id,display_name"), "Reading profiles");
const access = check(await db.from("workspace_access").select("*"), "Reading access");
const homes = check(await db.from("qa_homes").select("*"), "Reading homes");
const director = profiles.find(profile => profile.role === "director");
if (!director) fail("No director profile found.");

const profileByManager = new Map(profiles.filter(p => p.manager_id).map(p => [p.manager_id, p]));
const accessByUser = new Map(access.map(row => [row.user_id, row]));
const activeHomes = homes.filter(home => home.active !== false);
const homeIdsFor = preset => {
  if (preset.homes === "all") return activeHomes.map(h => h.id);
  if (preset.homes === "supported-living") return activeHomes.filter(h => norm(h.provision).includes("supported living")).map(h => h.id);
  if (preset.homes === "own") return activeHomes.filter(h => norm(h.name).includes(norm(preset.home))).map(h => h.id);
  return [];
};

const plan = [];
for (const manager of [...managers].sort((a, b) => a.name.localeCompare(b.name))) {
  const profile = profileByManager.get(manager.id);
  if (profile?.role === "director") continue;
  const preset = presetFor(manager.name);
  const skip = SKIP.some(name => norm(manager.name).includes(name));
  let todo;
  if (skip) todo = "skip (pending removal)";
  else if (!preset) todo = "skip (no access proposed; do it by hand)";
  else if (!profile && !manager.email) todo = "skip (no email: add it in Settings first)";
  else todo = profile ? "add access" : "create login + add access";
  plan.push({ manager, profile, preset, todo, homeIds: preset ? homeIdsFor(preset) : [] });
}

console.log(`\n${apply ? "APPLYING" : "PREVIEW (nothing is changed; run with --apply)"}\n`);
for (const row of plan) {
  const homesText = row.homeIds.length ? ` · QA homes: ${row.homeIds.map(id => homes.find(h => h.id === id)?.name).join(", ")}` : "";
  console.log(`- ${row.manager.name} <${row.manager.email || "no email"}> · ${row.profile ? "login active" : "no login"} → ${row.todo}${row.preset ? homesText : ""}`);
}
const work = plan.filter(row => row.todo.startsWith("create") || row.todo.startsWith("add"));
if (!apply) { console.log(`\n${work.length} people would be updated. Nothing was changed.`); process.exit(0); }

const password = work.some(row => !row.profile) ? await askPassword() : null;
if (password !== null && password.length < 8) fail("The password needs at least 8 characters.");

const done = [];
for (const row of work) {
  const { manager, preset } = row;
  let userId = row.profile?.id;
  if (!userId) {
    const created = await db.auth.admin.createUser({ email: manager.email.trim().toLowerCase(), password, email_confirm: true, user_metadata: { display_name: manager.name } });
    if (created.error || !created.data.user) { console.log(`✗ ${manager.name}: ${created.error?.message ?? "could not create login"}`); continue; }
    userId = created.data.user.id;
    const linked = await db.from("profiles").update({ display_name: manager.name, role: "manager", manager_id: manager.id }).eq("id", userId);
    if (linked.error) { await db.auth.admin.deleteUser(userId); console.log(`✗ ${manager.name}: ${linked.error.message}`); continue; }
  }
  const current = accessByUser.get(userId) ?? {};
  const sections = [...new Set([...(current.visible_sections ?? []), ...preset.sections])];
  const flags = Object.fromEntries(["workbook", "qa", "finance", "hr", "maintenance", "can_manage_maintenance", "is_admin"].map(key => [key, Boolean(current[key]) || Boolean(preset.flags[key])]));
  const saved = await db.from("workspace_access").upsert({ user_id: userId, ...flags, visible_sections: sections });
  if (saved.error) { console.log(`✗ ${manager.name}: access not saved (${saved.error.message})`); continue; }
  if (preset.perms) {
    const perms = Object.fromEntries(Object.entries(preset.perms).map(([key, value]) => [key, Boolean(manager[key]) || value]));
    const savedPerms = await db.from("managers").update(perms).eq("id", manager.id);
    if (savedPerms.error) console.log(`! ${manager.name}: workbook permissions not saved (${savedPerms.error.message})`);
  }
  if (row.homeIds.length) {
    const member = await db.from("qa_members").upsert({ user_id: userId, email: manager.email, display_name: manager.name, active: true, invited_by: director.id }, { onConflict: "user_id" }).select("id").single();
    if (member.error) console.log(`! ${manager.name}: QA homes not saved (${member.error.message})`);
    else {
      const existing = check(await db.from("qa_member_homes").select("home_id").eq("member_id", member.data.id), "Reading QA homes");
      const missing = row.homeIds.filter(id => !existing.some(e => e.home_id === id));
      if (missing.length) { const added = await db.from("qa_member_homes").insert(missing.map(home_id => ({ member_id: member.data.id, home_id, assigned_by: director.id }))); if (added.error) console.log(`! ${manager.name}: QA homes not saved (${added.error.message})`); }
    }
  }
  done.push(manager.name);
  console.log(`✓ ${manager.name}: ${row.profile ? "access added" : "login created and access added"}`);
}
console.log(`\nDone: ${done.length} of ${work.length}. Check them in Settings › Users & permissions.`);
