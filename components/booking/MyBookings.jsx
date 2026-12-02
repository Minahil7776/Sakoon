"use client";

import Link from "next/link";
import { useAppointments } from "./useAppointments";
import s from "./booking.module.css";

export default function MyBookings({ name }) {
  const [appointments] = useAppointments();
  const mine = appointments.filter((appointment) =>
    appointment.client === name && !["declined", "cancelled"].includes(appointment.status)
  );

  if (!mine.length) return null;

  return (
    <section className={s.panel}>
      <header className={s.panelHead}>
        <h2>Your bookings</h2>
        <Link href="/dashboard/appointments" className={s.link}>View all</Link>
      </header>
      {mine.slice(0, 3).map((appointment) => (
        <div key={appointment.id} className={s.request}>
          <div><b>{appointment.date} · {appointment.time}</b><small>{appointment.type} · {appointment.payment}</small></div>
          <span className={s.chip}>{appointment.status === "pending" ? "Awaiting confirmation" : appointment.status}</span>
        </div>
      ))}
    </section>
  );
}
