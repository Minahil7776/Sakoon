import "./psychologist.css";
import Link from "next/link";
import { requirePsychologist } from "@/lib/psychologist";
import { getOwnProfile } from "@/lib/profile";
import PsychNav from "./PsychNav";
import { Avatar, STATUS } from "./ui";
import { ILogout } from "./icons";

export const metadata = { title: "Psychologist — Sakoon", robots: { index: false, follow: false } };

export default async function PsychologistLayout({ children }) {
  const user = await requirePsychologist({ allowInactive: true });
  const profile = await getOwnProfile(user.id);
  const st = STATUS[profile.verificationStatus];
  const license = profile.qualifications.find((q) => q.type === "license");

  return (
    <div className="p-shell">
      <aside className="p-side">
        <Link href="/psychologist" className="p-brand">
          <img className="p-logo" src="/sakoon_logo.jfif" alt="Sakoon" />
          Sakoon
        </Link>
        <Link href="/psychologist/profile" className="p-me-link">
        <div className="p-me">
          
          <Avatar name={user.fullName} url={profile.photoUrl} />
          <div><strong>{user.fullName}</strong><span>{profile.title ?? "Psychologist"}</span></div>
        </div>
        </Link>

        <PsychNav />

        <div className={`p-verify ${st.tone}`}>
          <strong>{st.title}</strong>
          {license?.reference && <span>Lic. {license.reference}</span>}
          <form action="/api/auth/logout" method="post">
            <button className="p-link"><ILogout size={15} /> Sign out</button>
          </form>
        </div>
      </aside>
      <main className="p-main">{children}</main>
    </div>
  );
}
