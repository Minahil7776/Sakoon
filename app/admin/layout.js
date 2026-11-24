import { Suspense } from "react";
import "./admin.css";
import Link from "next/link";
import { requireAdmin } from "@/lib/admin";
import { prisma } from "@/lib/prisma";
import { BOOKABLE_THRESHOLD } from "@/lib/profile";
import AdminNav from "./AdminNav";
import { Avatar } from "./ui";
import { ILogout } from "./icons";

export const metadata = { title: "Admin — Sakoon", robots: { index: false, follow: false } };

async function AdminNavigation() {
  const pending = await prisma.psychologistProfile.count({
    where: { verificationStatus: "pending", profileStrength: { gte: BOOKABLE_THRESHOLD } },
  });
  return <AdminNav pending={pending} />;
}

export default async function AdminLayout({ children }) {
  const admin = await requireAdmin();

  return (
    <div className="a-shell">
      <aside className="a-side">
        <Link href="/admin" className="a-brand">
         <img className="sakoon-logo" src="/sakoon_logo.jfif" alt="Sakoon Admin" />
          Sakoon <small>Admin</small>
        </Link>
        <Suspense fallback={<AdminNav pending={0} />}>
          <AdminNavigation />
        </Suspense>
        <div className="a-me">
          <Avatar name={admin.fullName} />
          <div><strong>{admin.fullName}</strong><span>Administrator</span></div>
          <form action="/api/auth/logout" method="post">
            <button className="a-ico-btn" aria-label="Sign out" title="Sign out"><ILogout /></button>
          </form>
        </div>
      </aside>
      <main className="a-main">{children}</main>
    </div>
  );
}
