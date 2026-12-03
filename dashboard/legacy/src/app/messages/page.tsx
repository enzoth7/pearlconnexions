import { WebsiteMessagesWorkspace } from "@/components/website-messages-workspace";
import { requireSection } from "@/lib/auth";

export default async function EnquiriesPage() {
  const { context } = await requireSection("messages.enquiries");
  return <WebsiteMessagesWorkspace key="enquiry" kind="enquiry" canDelete={context.role === "director"} />;
}
