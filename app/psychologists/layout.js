import Link from "next/link";
import { redirect } from "next/navigation";
import "../dashboard/client.css";
import { currentUser } from "@/lib/booking";
import { homeForRole } from "@/lib/role-routes";
import ClientNav from "../dashboard/ClientNav";
import { IHome, ILogin, ILogout, IPeople, IUserPlus } from "../dashboard/icons";

export default async function PublicPsychologistsLayout({ children }) {
  const user = await currentUser();
  if (user && user.role !== "client") redirect(homeForRole(user.role));
  const initials = user?.fullName.split(" ").filter(Boolean).slice(0, 2).map((word) => word[0]).join("").toUpperCase();
  return (
    <div className="c-shell">
      <header className="c-top">
        <div className="c-top-in">
          <Link href={user ? "/dashboard" : "/"} className="c-brand">
            <img className="c-logo" src="/sakoon_logo.jfif" alt="Sakoon" />
            Sakoon
          </Link>
          {user ? (
            <ClientNav />
          ) : (
            <nav className="c-nav c-public-nav" aria-label="Main navigation">
              <Link href="/"><IHome size={17} /><span>Home</span></Link>
              <Link href="/psychologists" className="on"><IPeople size={17} /><span>Psychologists</span></Link>
            </nav>
          )}
          {user ? (
            <div className="c-user">
              <Link href="/dashboard" className="c-profile" aria-label={`Open ${user.fullName}'s dashboard`}>
                <span className="c-initials" aria-hidden="true">{initials}</span>
                <span className="c-profile-name">{user.fullName}</span>
              </Link>
              <form action="/api/auth/logout" method="post">
                <button className="c-iconbtn" aria-label="Sign out" title="Sign out"><ILogout size={17} /></button>
              </form>
            </div>
          ) : (
            <div className="c-user">
              <Link href="/login" className="c-btn"><ILogin size={18} />Log in</Link>
              <Link href="/register" className="c-btn solid"><IUserPlus size={18} />Create account</Link>
            </div>
          )}
        </div>
      </header>
      <main className="c-main">{children}</main>
      <footer className="c-foot">
        <p>© {new Date().getFullYear()} Sakoon. In an emergency, call 1122. Sakoon is not emergency care.</p>
      </footer>
    </div>
  );
}
