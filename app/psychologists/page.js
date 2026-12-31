import FindPsychologistsPage from "@/components/FindPsychologistsPage";

export const metadata = { title: "Find a psychologist — Sakoon" };

export default function PublicFindPsychologists({ searchParams }) {
  return (
    <FindPsychologistsPage
      searchParams={searchParams}
      basePath="/psychologists"
      homeHref="/"
      homeLabel="Back to home"
    />
  );
}
