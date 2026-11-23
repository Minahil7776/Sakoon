import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getPasswordChangeSession } from "@/lib/auth";
import AuthShell from "@/components/AuthShell";
import PasswordChangeForm from "./PasswordChangeForm";

export const metadata = { title: "Set a new password — Sakoon", robots: { index: false, follow: false } };

export default async function ChangePasswordPage() {
  const session = await getPasswordChangeSession();
  if (!session) redirect("/login");

  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { role: true, status: true, mustChangePassword: true },
  });
  if (!user || user.role !== "admin" || user.status !== "active" || !user.mustChangePassword)
    redirect("/api/auth/expired");

  return (
    <AuthShell>
      <h1>Set a new password</h1>
      <p className="lead">For your security, create a new password before continuing to the admin system.</p>
      <PasswordChangeForm />
    </AuthShell>
  );
}
