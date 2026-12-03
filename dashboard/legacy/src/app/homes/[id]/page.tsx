import { HomeEditor } from "@/components/home-editor";
import { requireSection } from "@/lib/auth";
import { canOpenSection } from "@/lib/workspace-sections";

export default async function HomePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { context } = await requireSection("homes.register");
  const director = context.role === "director";
  const website = director || canOpenSection(context, "settings.website");
  return <HomeEditor key={id} homeId={id === "new" ? "new" : id} canEditDetails={director && context.isAdmin} canEditWebsite={website} canSeeWebsite={website} />;
}
