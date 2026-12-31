"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { IGrid, ICard, IEye, ICalendar } from "./icons";

const ITEMS = [
  { href: "/psychologist", label: "Overview", icon: IGrid },
  { href: "/psychologist/appointments", label: "Appointments", icon: ICalendar },
  { href: "/psychologist/profile", label: "Profile & availability", icon: ICard },
  { href: "/psychologist/profile/preview", label: "Preview as client", icon: IEye },
];

export default function PsychNav({ active }) {
  const path = usePathname();
  return (
    <nav className="p-nav" aria-label="Psychologist">
      {ITEMS.map(({ href, label, icon: Icon }) => {
        const key = href === "/psychologist" ? "overview"
          : href === "/psychologist/appointments" ? "appointments"
            : href === "/psychologist/profile/preview" ? "preview" : "profile";
        const on = active ? active === key : path === href;
        return (
          <Link key={href} href={href} className={on ? "on" : ""} aria-current={on ? "page" : undefined}>
            <Icon /><span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
