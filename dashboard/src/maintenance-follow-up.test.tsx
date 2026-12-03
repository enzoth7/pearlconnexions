// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { maintenanceEmail, maintenanceRecipient } from "../server/maintenance-mail.mjs";

const api = vi.hoisted(() => ({ inserted: vi.fn(), updated: vi.fn(), uploaded: vi.fn(), privateCall: vi.fn(), saveCase: vi.fn() }));
vi.mock("./shims/private-call", () => ({ privateCall: api.privateCall }));
vi.mock("../legacy/src/lib/qa-cases-client", () => ({ saveCase: api.saveCase }));
vi.mock("./shims/supabase", () => {
  const escalation = { id: "e1", record_id: "r", reason: "Waiting for a part", escalated_by_name: "Example lead", escalated_at: "2026-11-28T10:00:00Z", resolution: "", resolved_by_name: "", resolved_at: null };
  return { supabase: {
    auth: { getSession: async () => ({ data: { session: { user: { id: "u1" } } } }) },
    storage: { from: () => ({ upload: async (path: string) => { api.uploaded(path); return { error: null }; }, remove: async () => ({}), createSignedUrls: async () => ({ data: [], error: null }) }) },
    from: (table: string) => ({
      select: () => Object.assign(Promise.resolve({ data: [], error: null }), { in: () => ({ eq: () => ({ order: async () => ({ data: [], error: null }) }) }) }),
      insert: (values: object) => {
        api.inserted(table, values);
        return Object.assign(Promise.resolve({ error: null }), { select: () => ({ single: async () => ({ data: { ...escalation, ...values }, error: null }) }) });
      },
      update: (values: object) => { api.updated(values); return { eq: () => ({ select: () => ({ maybeSingle: async () => ({ data: { ...escalation, ...values, resolved_at: "2026-11-28T12:00:00Z", resolved_by_name: "Example admin" }, error: null }) }) }) }; },
    }),
  } };
});

import { EscalationPanel } from "../legacy/src/components/maintenance-follow-up";
import { MaintenanceIssues, MaintenanceOverview } from "../legacy/src/components/maintenance-workspace";
import { photoProblem } from "../legacy/src/lib/maintenance-follow-up";
import { caseDataSchema, type CaseRecord } from "../legacy/src/lib/qa-capture";
import { SupportManagerSelect } from "../legacy/src/workbook/components/support-manager-select";

afterEach(() => { cleanup(); vi.clearAllMocks(); });
const homes = [{ id: "00000000-0000-4000-8000-000000000101", code: "CH1", name: "Home A", address: null, provision: "Supported Living" as const, total_beds: null, active: true }];
const open = { id: "e1", record_id: "r", reason: "Waiting for a part", escalated_by_name: "Example lead", escalated_at: "2026-11-28T10:00:00Z", resolution: "", resolved_by_name: "", resolved_at: null };
const record = (patch: Partial<CaseRecord>): CaseRecord => ({ id: "00000000-0000-4000-8000-000000000301", version: 1, schema_version: 2, kind: "maintenance", home_id: homes[0].id, occurred_on: "2026-11-03", title: "Window repair", status: "In progress", is_draft: false, data: caseDataSchema.parse({ category: "Furniture", priority: "High", location: "Lounge", description: "Broken" }), actions: [], reviews: [], ...patch });

describe("maintenance escalation", () => {
  it("asks for a reason, saves it and says when the email could not be sent", async () => {
    api.privateCall.mockResolvedValue({ ok: false, notConfigured: true });
    const onChange = vi.fn();
    render(<EscalationPanel recordId="r" escalations={[]} canEscalate canResolve={false} onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Escalate issue" }));
    fireEvent.click(screen.getByRole("button", { name: "Send escalation" }));
    expect(screen.getByRole("alert").textContent).toContain("Explain why");
    expect(api.inserted).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText("Why is it stuck?"), { target: { value: " Waiting for a part " } });
    fireEvent.click(screen.getByRole("button", { name: "Send escalation" }));
    await waitFor(() => expect(api.inserted).toHaveBeenCalledWith("maintenance_escalations", { record_id: "r", reason: "Waiting for a part" }));
    expect((await screen.findByRole("status")).textContent).toBe("Escalated. The email to admin could not be sent.");
    expect(onChange).toHaveBeenCalled();
  });

  it("lets only whoever manages maintenance resolve it", async () => {
    const view = render(<EscalationPanel recordId="r" escalations={[open]} canEscalate canResolve={false} onChange={vi.fn()} />);
    expect(screen.getByText("Escalated")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Resolve escalation" })).toBeNull();
    view.rerender(<EscalationPanel recordId="r" escalations={[open]} canEscalate canResolve onChange={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: "Resolve escalation" }));
    fireEvent.change(screen.getByLabelText("How was it resolved?"), { target: { value: "Part arrived" } });
    fireEvent.click(screen.getByRole("button", { name: "Save resolution" }));
    await waitFor(() => expect(api.updated).toHaveBeenCalledWith({ resolution: "Part arrived" }));
  });

  it("marks escalated issues in the table and counts them in the overview", () => {
    render(<MaintenanceIssues homes={homes} records={[record({ escalations: [open] })]} canManageMaintenance />);
    expect(within(screen.getByRole("table")).getByText("Escalated")).toBeTruthy();
    cleanup();
    render(<MaintenanceOverview homes={homes} records={[record({ escalations: [open] })]} />);
    expect(screen.getByRole("link", { name: /Escalated/ }).textContent).toBe("Escalated1");
  });
});

describe("maintenance photos", () => {
  it("accepts photos only, up to 20 MB", () => {
    expect(photoProblem({ name: "a.jpg", type: "image/jpeg", size: 1000 })).toBe("");
    expect(photoProblem({ name: "a.pdf", type: "application/pdf", size: 1000 })).toContain("JPG, PNG or WebP");
    expect(photoProblem({ name: "a.jpg", type: "image/jpeg", size: 21 * 1024 * 1024 })).toContain("20 MB");
  });

  it("uploads the before photos and emails admin once the new issue is registered", async () => {
    api.saveCase.mockResolvedValue({ ok: true, message: "Record saved." });
    api.privateCall.mockResolvedValue({ ok: true });
    const { container } = render(<MaintenanceIssues homes={homes} records={[record({ is_draft: true, version: 1, status: "Reported" })]} canManageMaintenance />);
    fireEvent.click(screen.getByRole("button", { name: "Open Window repair" }));
    expect(await screen.findByRole("heading", { name: "After photos" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Save issue" }));
    await waitFor(() => expect(api.privateCall).toHaveBeenCalledTimes(1));
    expect(api.privateCall.mock.calls[0][0]).toBe("notify-maintenance");
    await waitFor(() => expect(container.textContent).toContain("Issue saved. Admin has been emailed."));
    fireEvent.click(screen.getByRole("button", { name: "Add issue" }));
    const input = screen.getByLabelText("Add before photos");
    fireEvent.change(input, { target: { files: [new File(["x"], "leak.jpg", { type: "image/jpeg" })] } });
    expect(screen.getByText("leak.jpg")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Save draft" }));
    await waitFor(() => expect(api.uploaded).toHaveBeenCalledTimes(1));
    expect(api.uploaded.mock.calls[0][0]).toMatch(/^maintenance_before\/[0-9a-f-]{36}\//);
    expect(api.privateCall).toHaveBeenCalledTimes(1);
  });
});

describe("maintenance email", () => {
  it("goes to admin, keeps the description out and escapes what people typed", () => {
    expect(maintenanceRecipient(false)).toBe("admin@pearlconnexions.com");
    const { subject, html } = maintenanceEmail({ record: { reference: "MT-001", title: "<b>Leak</b>", occurred_on: "2026-11-28", status: "Reported", data: { priority: "Urgent", category: "Other", category_other: "Roof", description: "Private detail" } }, homeName: "Home A", escalation: null, link: "https://example.test/maintenance" });
    expect(subject).toBe("URGENT maintenance issue: MT-001, Home A");
    expect(html).toContain("&lt;b&gt;Leak&lt;/b&gt;");
    expect(html).toContain("Roof");
    expect(html).not.toContain("Private detail");
  });
});

describe("support manager choice", () => {
  it("posts the saved person and keeps them listed even outside the current choices", () => {
    const { container } = render(<SupportManagerSelect id="support" options={[{ id: "1", name: "Example One" }]} current={{ id: "2", name: "Example Two" }} />);
    const hidden = () => (container.querySelector('input[name="support_manager_id"]') as HTMLInputElement).value;
    expect(hidden()).toBe("2");
    fireEvent.keyDown(screen.getByRole("combobox", { name: "Support manager" }), { key: "ArrowDown" });
    expect(screen.getByRole("option", { name: "Example Two" })).toBeTruthy();
    fireEvent.click(screen.getByRole("option", { name: "None" }));
    expect(hidden()).toBe("");
  });
});
