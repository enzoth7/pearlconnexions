import { describe, expect, it } from "vitest";
import { filterMessages, messageReply, messageSender, type WebsiteMessage } from "../legacy/src/lib/website-messages";
import { canOpenSection } from "../legacy/src/lib/workspace-sections";
import { matchRoute } from "./routes";

const row = (patch: Partial<WebsiteMessage>): WebsiteMessage => ({ id: "1", kind: "feedback", name: "", email: "", phone: "", contact: "", service: "", area: "", message: "Hello", status: "New", internal_notes: "", version: 1, created_at: "2026-11-28T23:30:00Z", ...patch });

describe("website messages", () => {
  it("names the sender and keeps anonymous feedback anonymous", () => {
    expect(messageSender(row({ name: "Example" }))).toBe("Example");
    expect(messageSender(row({ contact: "a@example.com" }))).toBe("a@example.com");
    expect(messageSender(row({}))).toBe("Anonymous");
  });

  it("recognises an email or a telephone in the single contact field", () => {
    expect(messageReply(row({ contact: "a@example.com" }))).toEqual({ email: "a@example.com", phone: "" });
    expect(messageReply(row({ contact: "07700 900123" }))).toEqual({ email: "", phone: "07700 900123" });
    expect(messageReply(row({ contact: "ask reception" }))).toEqual({ email: "", phone: "" });
  });

  it("filters by sender, text, status and London date", () => {
    const rows = [row({ id: "1", name: "Ana", message: "Noise at night" }), row({ id: "2", status: "Closed", created_at: "2026-07-01T23:30:00Z" })];
    expect(filterMessages(rows, { from: "ana" }).map(item => item.id)).toEqual(["1"]);
    expect(filterMessages(rows, { text: "NOISE" }).map(item => item.id)).toEqual(["1"]);
    expect(filterMessages(rows, { status: "Closed" }).map(item => item.id)).toEqual(["2"]);
    expect(filterMessages(rows, { received: "2026-07-02" }).map(item => item.id)).toEqual(["2"]);
  });

  it("keeps enquiries and complaints behind separate permissions", () => {
    const enquiries = { role: "pending", sections: ["messages.enquiries"] };
    expect(canOpenSection(enquiries, "messages.enquiries")).toBe(true);
    expect(canOpenSection(enquiries, "messages.feedback")).toBe(false);
    expect(canOpenSection({ role: "pending" }, "messages.feedback")).toBe(false);
    expect(canOpenSection({ role: "director" }, "messages.feedback")).toBe(true);
    expect(matchRoute("/messages")?.route.section).toBe("messages.enquiries");
    expect(matchRoute("/messages/feedback")?.route.section).toBe("messages.feedback");
  });
});
