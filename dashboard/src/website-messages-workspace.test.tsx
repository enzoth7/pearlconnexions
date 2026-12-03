// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";

const db = vi.hoisted(() => {
  const rows = [
    { id: "a", kind: "feedback", name: "", email: "", phone: "", contact: "07700 900123", service: "", area: "", message: "The kitchen is noisy", status: "New", internal_notes: "", version: 1, created_at: "2026-11-28T10:00:00Z" },
  ];
  return { rows, update: vi.fn(), eq: vi.fn() };
});

vi.mock("./shims/supabase", () => ({
  supabase: {
    from: () => ({
      select: () => ({ eq: () => ({ order: async () => ({ data: db.rows, error: null }) }) }),
      update: (values: Record<string, unknown>) => {
        db.update(values);
        const chain = {
          eq: (column: string, value: unknown) => { db.eq(column, value); return chain; },
          select: () => ({ maybeSingle: async () => ({ data: { ...db.rows[0], ...values }, error: null }) }),
        };
        return chain;
      },
    }),
  },
}));

import { WebsiteMessagesWorkspace } from "../legacy/src/components/website-messages-workspace";
import { WorkspaceNavigation } from "./shims/workspace-navigation";

afterEach(() => { cleanup(); vi.clearAllMocks(); });

it("lists a message, opens the detail and saves notes with the next version", async () => {
  render(<WebsiteMessagesWorkspace kind="feedback" canDelete={false} />);
  fireEvent.click(await screen.findByRole("button", { name: "Open the message from 07700 900123" }));
  const dialog = within(await screen.findByRole("dialog"));
  expect(dialog.getByRole("link", { name: "07700 900123" }).getAttribute("href")).toBe("tel:07700900123");
  expect(dialog.queryByRole("button", { name: "Delete" })).toBeNull();
  fireEvent.change(dialog.getByLabelText("Internal notes"), { target: { value: " Called back " } });
  fireEvent.click(dialog.getByRole("button", { name: "Save" }));
  await waitFor(() => expect(db.update).toHaveBeenCalledWith({ status: "New", internal_notes: "Called back", version: 2 }));
  expect(db.eq).toHaveBeenCalledWith("version", 1);
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
});

it("shows Messages in the menu only to people with a messages permission", () => {
  history.replaceState(null, "", "/messages");
  const menu = (sections: string[]) => render(<WorkspaceNavigation name="Manager" qaRole="house_lead" workbookRole={null} finance={false} hr={false} isAdmin={false} maintenance={false} sections={sections as never}>Content</WorkspaceNavigation>);
  const first = menu(["messages.enquiries"]);
  expect(document.body.textContent).toContain("Enquiries");
  expect(document.body.textContent).not.toContain("Feedback and complaints");
  first.unmount();
  menu(["hr.employees"]);
  expect(document.body.textContent).not.toContain("Messages");
});
