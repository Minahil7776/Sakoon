import { redirect } from "next/navigation";

export const metadata = { title: "Book a consultation — Sakoon" };

export default async function LegacyBookingPage({ searchParams }) {
  const params = await searchParams;
  const psychologistId = params?.psychologist;
  if (typeof psychologistId === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(psychologistId))
    redirect(`/psychologists/${psychologistId}/book`);
  redirect("/psychologists");
}
