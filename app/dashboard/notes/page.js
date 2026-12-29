import { prisma } from "@/lib/prisma";
import { requireClient } from "@/lib/client";
import s from "../dashboard.module.css";

export const metadata = { title: "Notes from your psychologist — Sakoon" };

const dateLabel = (date) =>
  new Intl.DateTimeFormat("en", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Karachi",
  }).format(date);

export default async function SharedNotesPage() {
  const user = await requireClient();
  const notes = await prisma.clinicalNote.findMany({
    where: {
      sharedWithClient: true,
      consultation: { clientId: user.id },
    },
    orderBy: { createdAt: "desc" },
    include: {
      consultation: {
        include: {
          psychologist: {
            include: { user: { select: { fullName: true } } },
          },
        },
      },
    },
  });

  return (
    <div className={s.root}>
      <header className={s.welcome}>
        <div>
          <h1>Notes from your psychologist</h1>
          <p>Notes your psychologist has chosen to share with you.</p>
        </div>
      </header>

      <section className={s.panel} aria-label="Shared notes">
        {notes.length === 0 ? (
          <p className={s.empty}>Your psychologist’s shared notes will appear here.</p>
        ) : (
          <div className={s.sharedNotes}>
            {notes.map((note) => (
              <article key={note.id} className={s.sharedNote}>
                <div className={s.head}>
                  <strong>{note.title}</strong>
                  <small>
                    <time dateTime={note.createdAt.toISOString()}>{dateLabel(note.createdAt)}</time>
                  </small>
                </div>
                <p>{note.content}</p>
                <small>Shared by {note.consultation.psychologist.user.fullName}</small>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
