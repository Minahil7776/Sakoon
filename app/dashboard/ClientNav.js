"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/dashboard", label: "Home", exact: true },
  { href: "/dashboard/psychologists", label: "Find a psychologist" },
  { href: "/dashboard/appointments", label: "My appointments" },
  { href: "/dashboard/notes", label: "Notes" },
];

export default function ClientNav() {
  const path = usePathname();
  return (
    <nav className="c-nav" aria-label="Main">
      {ITEMS.map(({ href, label, exact }) => {
        const on = exact ? path === href : path.startsWith(href);
        return <Link key={href} href={href} className={on ? "on" : ""} aria-current={on ? "page" : undefined}>{label}</Link>;
      })}
    </nav>
  );
}
