import "./client.css";
import Link from "next/link";
import { requireClient } from "@/lib/client";
import { EMERGENCY_NUMBER } from "@/lib/search";
import ClientNav from "./ClientNav";
import { ILogout } from "./icons";

export const metadata = { title: "Sakoon", robots: { index: false, follow: false } };

export default async function ClientLayout({ children }) {
  const user = await requireClient();
  const initials = user.fullName.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

  return (
    <div className="c-shell">
      <header className="c-top">
        <div className="c-top-in">
          <Link href="/dashboard" className="c-brand">
            <img className="c-logo" src="/sakoon_logo.jfif" alt="Sakoon" />
            Sakoon
          </Link>
          <ClientNav />
          <div className="c-user">
            <span className="c-initials" aria-hidden="true">{initials}</span>
            <Link href="/dashboard" className="c-uname">
              {user.fullName}
            </Link>
            <form action="/api/auth/logout" method="post">
              <button className="c-iconbtn" aria-label="Sign out" title="Sign out"><ILogout size={17} /></button>
            </form>
          </div>
        </div>
      </header>

      <main className="c-main">{children}</main>

      <footer className="c-foot">
        <p>© {new Date().getFullYear()} Sakoon. Sakoon doesn’t replace emergency care. If you’re in immediate danger, call your local emergency number ({EMERGENCY_NUMBER}).</p>
      </footer>
    </div>
  );
}
