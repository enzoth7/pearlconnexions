import { WebsiteMessagesWorkspace } from "@/components/website-messages-workspace";
import { requireSection } from "@/lib/auth";

export default async function FeedbackPage() {
  const { context } = await requireSection("messages.feedback");
  return <WebsiteMessagesWorkspace key="feedback" kind="feedback" canDelete={context.role === "director"} />;
}
