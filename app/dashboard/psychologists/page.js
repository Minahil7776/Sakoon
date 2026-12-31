import { requireClient } from "@/lib/client";
import FindPsychologistsPage from "@/components/FindPsychologistsPage";

export const metadata = { title: "Find a psychologist — Sakoon" };

export default async function FindPsychologists({ searchParams }) {
  await requireClient();
  return <FindPsychologistsPage searchParams={searchParams} basePath="/dashboard/psychologists" />;
}
