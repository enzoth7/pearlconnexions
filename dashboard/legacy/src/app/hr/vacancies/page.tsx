import { HrVacanciesWorkspace } from "@/components/hr-vacancies-workspace";
import { requireSection } from "@/lib/auth";

export default async function Page() {
  await requireSection("hr.vacancies");
  return <HrVacanciesWorkspace />;
}
