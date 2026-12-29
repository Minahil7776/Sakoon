import { prisma } from "@/lib/prisma";
import { requireClient } from "@/lib/client";
import JournalEntryCard from "./JournalEntryCard";
import s from "../dashboard.module.css";

export const metadata = { title: "Your private journal — Sakoon" };

export default async function PrivateJournalPage() {
  const user = await requireClient();
  const entries = await prisma.journalEntry.findMany({
    where: { clientId: user.id },
    orderBy: { updatedAt: "desc" },
    select: { id: true, title: true, content: true, updatedAt: true },
  });

  return (
    <div className={s.root}>
      <header className={s.welcome}>
        <div>
          <h1>Your private journal</h1>
          <p>These reflections are private and visible only to you.</p>
        </div>
      </header>

      <section className={s.panel} aria-label="Private journal entries">
        <h2>Saved entries</h2>
        {entries.length === 0 ? (
          <p className={s.empty}>Your saved private notes will appear here.</p>
        ) : (
          <div className={s.journalEntries}>
            {entries.map((entry) => (
              <JournalEntryCard key={entry.id} entry={entry} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
