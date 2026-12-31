import { notFound } from "next/navigation";
import BookingFlow from "@/components/booking/BookingFlow";
import { currentUser, getPsychologist } from "@/lib/booking";

export const metadata = { title: "Book a consultation — Sakoon" };

export default async function BookingPage({ params }) {
  const { id } = await params;
  const [psychologist, user] = await Promise.all([getPsychologist(id), currentUser()]);
  if (!psychologist) notFound();

  return <BookingFlow psychologist={psychologist} signedIn={user?.role === "client"} />;
}
