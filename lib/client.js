import { cache } from "react";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

/** Authoritative client check, deduplicated per request. Sends other roles to their own area. */
export const requireClient = cache(async () => {
  const session = await getSession();
  if (!session) redirect("/login");
  const user = await prisma.user.findUnique({
    where: { id: session.userId },
    select: { id: true, fullName: true, email: true, role: true, status: true },
  });
  if (!user || user.status !== "active") redirect("/api/auth/expired");
  if (user.role === "admin") redirect("/admin");
  if (user.role === "psychologist") redirect("/psychologist");
  return user;
});
