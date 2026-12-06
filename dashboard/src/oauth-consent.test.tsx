// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { OAuthConsent } from "@/components/oauth-consent";

const mocks = vi.hoisted(() => ({
  role: "director",
  getSession: vi.fn(async () => ({ data: { session: { user: { id: "joel" } } } })),
  getAuthorizationDetails: vi.fn(async () => ({ data: { authorization_id: "abc", redirect_uri: "https://chatgpt.com/connector_platform_oauth_redirect", client: { name: "ChatGPT", uri: "" }, user: { email: "admin@pearlconnexions.com" }, scope: "openid email profile" }, error: null })),
  approveAuthorization: vi.fn(async () => ({ data: { redirect_url: "https://chatgpt.com/connector_platform_oauth_redirect?code=1" }, error: null })),
  denyAuthorization: vi.fn(async () => ({ data: { redirect_url: "https://chatgpt.com/connector_platform_oauth_redirect?error=access_denied" }, error: null })),
  navigate: vi.fn(),
}));
vi.mock("./shims/supabase", () => ({
  supabase: {
    auth: { getSession: mocks.getSession, oauth: { getAuthorizationDetails: mocks.getAuthorizationDetails, approveAuthorization: mocks.approveAuthorization, denyAuthorization: mocks.denyAuthorization } },
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: { role: mocks.role }, error: null }) }) }) }),
  },
}));
vi.mock("./shims/navigation", () => ({ navigate: mocks.navigate }));

const assign = vi.fn();
Object.defineProperty(window, "location", { value: { ...window.location, assign }, writable: true });
afterEach(() => { cleanup(); vi.clearAllMocks(); mocks.role = "director"; });

it("lets the director allow ChatGPT and returns to it", async () => {
  render(<OAuthConsent authorizationId="abc" />);
  const allow = await screen.findByRole("button", { name: /allow access/i });
  expect(screen.getByText("ChatGPT")).toBeTruthy();
  expect(screen.getByText(/chatgpt\.com/)).toBeTruthy();
  fireEvent.click(allow);
  await waitFor(() => expect(assign).toHaveBeenCalledWith("https://chatgpt.com/connector_platform_oauth_redirect?code=1"));
  expect(mocks.approveAuthorization).toHaveBeenCalledWith("abc", { skipBrowserRedirect: true });
});

it("only offers to cancel when the person is not the director", async () => {
  mocks.role = "manager";
  render(<OAuthConsent authorizationId="abc" />);
  expect(await screen.findByText(/only the director can connect/i)).toBeTruthy();
  expect(screen.queryByRole("button", { name: /allow access/i })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: /cancel/i }));
  await waitFor(() => expect(mocks.denyAuthorization).toHaveBeenCalledWith("abc", { skipBrowserRedirect: true }));
});

it("sends a signed-out person to the login and back", async () => {
  mocks.getSession.mockResolvedValueOnce({ data: { session: null } } as never);
  render(<OAuthConsent authorizationId="abc" />);
  await waitFor(() => expect(mocks.navigate).toHaveBeenCalledWith("/login?next=%2Foauth%2Fconsent%3Fauthorization_id%3Dabc", true));
});
