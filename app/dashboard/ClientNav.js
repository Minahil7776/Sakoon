"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ICalendar, INote, IPeople } from "./icons";

const ITEMS = [
  { href: "/dashboard/psychologists", label: "Find a psychologist", icon: IPeople },
  { href: "/dashboard/appointments", label: "My appointments", icon: ICalendar },
  { href: "/dashboard/notes", label: "Notes", icon: INote },
];

export default function ClientNav() {
  const path = usePathname();
  return (
    <nav className="c-nav" aria-label="Main">
      {ITEMS.map(({ href, label, icon: Icon }) => {
        const on = path.startsWith(href) ||
          (href === "/dashboard/psychologists" &&
            (path === "/psychologists" || path.startsWith("/psychologists/")));
        return (
          <Link key={href} href={href} className={on ? "on" : ""} aria-current={on ? "page" : undefined}>
            <Icon size={17} /><span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
