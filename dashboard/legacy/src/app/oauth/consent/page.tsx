import Image from "next/image";
import { AuthShell } from "@/components/auth-shell";
import { OAuthConsent } from "@/components/oauth-consent";

export default async function OAuthConsentPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const authorizationId = typeof params.authorization_id === "string" ? params.authorization_id : "";
  return (
    <AuthShell title="Connect an AI assistant" description="An assistant is asking to use your Pearl Connexions workspace on your behalf."
      brand={<Image src="/pearl-login-logo.jpg" alt="Pearl Connexions — Where every connexion counts" width={1080} height={678} preload className="mx-auto h-auto w-full max-w-[220px]" />}>
      <OAuthConsent authorizationId={authorizationId} />
    </AuthShell>
  );
}
