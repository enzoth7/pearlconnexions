"use client";

import { useEffect, useState } from "react";
import { Bot, Check, Loader2, LogIn } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { supabase } from "../../../src/shims/supabase";
import { navigate } from "../../../src/shims/navigation";

type Details = { authorization_id: string; redirect_uri: string; client: { name: string; uri: string }; user: { email: string }; scope: string };
type State =
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "ask"; details: Details; allowed: boolean }
  | { kind: "leaving"; message: string };

export const consentPath = (authorizationId: string) => `/oauth/consent?authorization_id=${encodeURIComponent(authorizationId)}`;
const hostOf = (value: string) => { try { return new URL(value).host; } catch { return value; } };
const expired = "This connection request has expired. Start the connection again from your AI assistant.";

/**
 * Consent screen of the dashboard's OAuth server (Supabase Auth). An assistant
 * such as ChatGPT sends the director here to allow it to use the dashboard MCP.
 */
export function OAuthConsent({ authorizationId }: { authorizationId: string }) {
  const [state, setState] = useState<State>({ kind: "loading" });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      if (!authorizationId) { setState({ kind: "error", message: "This link has no connection request. Start the connection again from your AI assistant." }); return; }
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { navigate(`/login?next=${encodeURIComponent(consentPath(authorizationId))}`, true); return; }
      const [profile, details] = await Promise.all([
        supabase.from("profiles").select("role").eq("id", session.user.id).maybeSingle(),
        supabase.auth.oauth.getAuthorizationDetails(authorizationId),
      ]);
      if (!active) return;
      if (details.error || !details.data) { setState({ kind: "error", message: details.error?.message || expired }); return; }
      const allowed = profile.data?.role === "director";
      if ("redirect_url" in details.data) {
        if (!allowed) { setState({ kind: "error", message: "Only the director can connect an assistant to the Pearl dashboard." }); return; }
        setState({ kind: "leaving", message: "Already allowed. Returning to your assistant…" });
        window.location.assign(details.data.redirect_url);
        return;
      }
      setState({ kind: "ask", details: details.data as Details, allowed });
    }
    load().catch(() => { if (active) setState({ kind: "error", message: "The dashboard could not load this request. Try again." }); });
    return () => { active = false; };
  }, [authorizationId]);

  async function decide(approve: boolean) {
    setBusy(true);
    const result = approve
      ? await supabase.auth.oauth.approveAuthorization(authorizationId, { skipBrowserRedirect: true })
      : await supabase.auth.oauth.denyAuthorization(authorizationId, { skipBrowserRedirect: true });
    if (result.error || !result.data?.redirect_url) { setBusy(false); setState({ kind: "error", message: result.error?.message || expired }); return; }
    setState({ kind: "leaving", message: approve ? "Access allowed. Returning to your assistant…" : "Access refused. Returning to your assistant…" });
    window.location.assign(result.data.redirect_url);
  }

  if (state.kind === "loading" || state.kind === "leaving") {
    return <div className="flex items-center gap-3 text-sm text-muted-foreground" role="status"><Loader2 className="size-4 animate-spin" aria-hidden="true" />{state.kind === "leaving" ? state.message : "Loading the request…"}</div>;
  }
  if (state.kind === "error") return <Alert variant="destructive"><AlertDescription>{state.message}</AlertDescription></Alert>;

  const { details, allowed } = state;
  const name = details.client.name?.trim() || "An AI assistant";
  return (
    <div className="space-y-5">
      <div className="flex items-start gap-3 rounded-xl border border-border bg-white p-4">
        <Bot className="mt-0.5 size-5 shrink-0 text-[#102c39]" aria-hidden="true" />
        <div className="min-w-0 text-sm leading-6">
          <strong className="block text-[#102c39]">{name}</strong>
          <small className="block break-all text-muted-foreground">Returns to {hostOf(details.redirect_uri)}</small>
        </div>
      </div>
      {allowed ? (
        <ul className="space-y-2 text-sm leading-6">
          {[
            "Read every area of the dashboard you can open: workbook, QA, maintenance, HR, finance, homes and messages.",
            "Make the changes you ask for in the chat, such as workbook reviews, maintenance status, message status, vacancies and recruitment stages.",
            "It acts as you, with your permissions. Every change is saved in the activity log under your name.",
          ].map(item => <li key={item} className="flex gap-2"><Check className="mt-1 size-4 shrink-0 text-emerald-700" aria-hidden="true" />{item}</li>)}
        </ul>
      ) : (
        <Alert variant="destructive"><AlertDescription>Only the director can connect an assistant to the Pearl dashboard.</AlertDescription></Alert>
      )}
      <div className="text-sm text-muted-foreground">Signed in as <strong className="text-foreground">{details.user.email}</strong>.</div>
      <div className="flex flex-col gap-2 sm:flex-row-reverse">
        {allowed ? <Button className="h-11 sm:flex-1" disabled={busy} onClick={() => void decide(true)}>{busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Check aria-hidden="true" />}Allow access</Button> : null}
        <Button variant="outline" className="h-11 sm:flex-1" disabled={busy} onClick={() => void decide(false)}>Cancel</Button>
      </div>
      <Button variant="link" className="h-auto px-0" onClick={() => navigate(`/login?switch=1&next=${encodeURIComponent(consentPath(authorizationId))}`)}><LogIn aria-hidden="true" />Use a different account</Button>
    </div>
  );
}
