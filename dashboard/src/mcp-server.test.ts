import { describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { checkColumn, checkSelect, effectiveStatus, fitRows, maintenanceProblems, nextActionReference, registerPearlTools, withholdSensitive } from "../server/mcp-tools.mjs";
import { protectedResourceMetadata, publicOrigin } from "../server/mcp.mjs";
import { effectiveStatus as dashboardStatus, nextActionReference as dashboardReference } from "@/workbook/lib/utils";
import { workspaceReturnPath } from "@/lib/workspace-return";
import type { ActionRecord } from "@/workbook/lib/utils";

const action = (fields: Partial<ActionRecord>) => ({ id: "a", reference: "HR01", title: "Test action", base_status: "In Progress", deadline: null, extended_deadline: null, completed_at: null, recurrence: null, signoffs: [], ...fields }) as unknown as ActionRecord;

describe("workbook rules match the dashboard", () => {
  const now = new Date("2026-12-06T12:00:00Z");
  const cases = [
    action({}),
    action({ deadline: "2026-12-01" }),
    action({ deadline: "2026-12-20", extended_deadline: "2026-12-30" }),
    action({ completed_at: "2026-11-30", deadline: "2026-11-01" }),
    action({ recurrence: "monthly", completed_at: "2026-12-02", deadline: "2026-12-10" }),
    action({ recurrence: "monthly", completed_at: "2026-12-02", deadline: "2026-12-10", signoffs: [{ id: "s", signed_off_at: "2026-12-03", signed_off_by_name: "Joel" }] as never }),
    action({ recurrence: "monthly", deadline: "2026-11-30" }),
  ];
  it("calculates the same status", () => {
    for (const item of cases) expect(effectiveStatus(item, now)).toBe(dashboardStatus(item, now));
  });
  it("allocates the same reference", () => {
    expect(nextActionReference("Human Resources", ["HR01", "HR02"], ["HR01", "HR02", "QA01"])).toBe(dashboardReference("Human Resources", ["HR01", "HR02"], ["HR01", "HR02", "QA01"]));
    expect(nextActionReference("Quality and Assurance", [], ["QA03"])).toBe(dashboardReference("Quality and Assurance", [], ["QA03"]));
  });
});

describe("data protection", () => {
  it("never returns Pearl's bank details", () => {
    expect(() => checkSelect("company_name,account_number")).toThrow();
    expect(() => checkSelect("*,settings:finance_settings(*)")).toThrow();
    expect(() => checkColumn("sort_code")).toThrow();
    expect(withholdSensitive([{ table_name: "finance_settings", new_data: { company_name: "Pearl", sort_code: "x", account_number: "y" } }])).toEqual([{ table_name: "finance_settings", new_data: { company_name: "Pearl" } }]);
  });
  it("only accepts plain select lists and column names", () => {
    expect(checkSelect("reference,title,home:qa_homes(name),priority:data->>priority")).toBe("reference,title,home:qa_homes(name),priority:data->>priority");
    expect(() => checkSelect("id;drop table actions")).toThrow();
    expect(checkColumn("data->>priority")).toBe("data->>priority");
    expect(() => checkColumn("status) or (1=1")).toThrow();
  });
  it("keeps large answers small", () => {
    const rows = Array.from({ length: 400 }, (_, index) => ({ index, text: "x".repeat(500) }));
    const fitted = fitRows(rows, 20_000);
    expect(fitted.truncated).toBe(true);
    expect(JSON.stringify(fitted.rows).length).toBeLessThanOrEqual(20_000);
  });
});

describe("maintenance status rules", () => {
  const job = { status: "In progress", occurred_on: "2026-12-01", data: { location: "Kitchen", priority: "High" }, actions: [] };
  it("asks for what the form asks for", () => {
    expect(maintenanceProblems(job)).toEqual(["owner", "start date (started_on)", "due date (due_on)"]);
    expect(maintenanceProblems({ ...job, data: { ...job.data, owner: "Maintenance", started_on: "2026-12-02", due_on: "2026-12-09" } })).toEqual([]);
    expect(maintenanceProblems({ ...job, status: "Completed", data: { ...job.data, closed_on: "2026-11-01", resolution: "Fixed" } })).toEqual(["a completion date on or after the start"]);
  });
});

describe("sign-in flow", () => {
  it("returns to the consent screen after login, and nowhere else outside the workspace", () => {
    expect(workspaceReturnPath("/oauth/consent?authorization_id=abc-123_x")).toBe("/oauth/consent?authorization_id=abc-123_x");
    expect(workspaceReturnPath("/oauth/consent?authorization_id=abc&next=//evil.example")).toBe("/");
    expect(workspaceReturnPath("//evil.example/oauth/consent?authorization_id=abc")).toBe("/");
    expect(workspaceReturnPath("/workbook/actions")).toBe("/workbook/actions");
  });
  it("describes the protected resource for ChatGPT", () => {
    const origin = publicOrigin({ headers: { host: "dashboardpc.vercel.app", "x-forwarded-proto": "https" } });
    expect(protectedResourceMetadata(origin, "https://example.supabase.co")).toMatchObject({ resource: "https://dashboardpc.vercel.app/mcp", authorization_servers: ["https://example.supabase.co/auth/v1"] });
  });
});

describe("MCP tools", () => {
  it("lists read tools as read-only and runs a search as the signed-in person", async () => {
    const queried: string[] = [];
    const chain = (table: string) => {
      const query: Record<string, unknown> = {};
      for (const method of ["select", "or", "eq", "ilike"]) query[method] = () => query;
      query.limit = async () => ({ data: table === "actions" ? [{ id: "6f1c2b9e-1d2a-4c3b-9e8f-0a1b2c3d4e5f", reference: "HR03", title: "Supervision plan" }] : [], error: null });
      return query;
    };
    const db = { from: (table: string) => { queried.push(table); return chain(table); }, rpc: async () => ({ data: null, error: null }) };
    const server = new McpServer({ name: "test", version: "1.0.0" });
    registerPearlTools(server, { db, admin: null, user: { id: "u", name: "Joel Samuel", role: "director", managerId: null }, origin: "https://dashboardpc.vercel.app", schemaColumns: async () => ({}) });
    const [clientSide, serverSide] = InMemoryTransport.createLinkedPair();
    const client = new Client({ name: "test-client", version: "1.0.0" });
    await Promise.all([server.connect(serverSide), client.connect(clientSide)]);

    const { tools } = await client.listTools();
    const byName = Object.fromEntries(tools.map(tool => [tool.name, tool]));
    expect(Object.keys(byName)).toEqual(expect.arrayContaining(["dashboard_overview", "query_table", "search", "fetch", "list_workbook_actions", "update_workbook_action", "update_maintenance_job", "update_home_vacancies"]));
    expect(byName.query_table.annotations?.readOnlyHint).toBe(true);
    expect(byName.update_workbook_action.annotations?.readOnlyHint).toBe(false);
    expect(JSON.stringify(byName.query_table.inputSchema)).not.toContain("finance_settings_bank");

    const result = await client.callTool({ name: "search", arguments: { query: "supervision" } });
    const payload = JSON.parse((result.content as { text: string }[])[0].text);
    expect(payload.results[0]).toEqual({ id: "action:6f1c2b9e-1d2a-4c3b-9e8f-0a1b2c3d4e5f", title: "HR03 · Supervision plan", url: "https://dashboardpc.vercel.app/workbook/actions/6f1c2b9e-1d2a-4c3b-9e8f-0a1b2c3d4e5f" });
    expect(queried).toContain("finance_invoices");

    const refused = await client.callTool({ name: "query_table", arguments: { table: "finance_settings", select: "account_number" } });
    expect(refused.isError).toBe(true);
    await client.close();
  });
});
