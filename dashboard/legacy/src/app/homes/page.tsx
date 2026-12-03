import { HomesWorkspace } from "@/components/homes-workspace";
import { requireSection } from "@/lib/auth";
import { canOpenSection } from "@/lib/workspace-sections";

export default async function HomesPage() {
  const { context } = await requireSection("homes.register");
  const director = context.role === "director";
  const website = director || canOpenSection(context, "settings.website");
  return <HomesWorkspace canAddHomes={director && context.isAdmin} canSeeWebsite={website} />;
}
