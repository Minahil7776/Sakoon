"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireClient } from "@/lib/client";

const journalEntrySchema = z.object({
  title: z.string().trim().max(100, "Keep the title under 100 characters."),
  content: z
    .string()
    .trim()
    .min(1, "Write a note before saving.")
    .max(5000, "Keep your note under 5,000 characters."),
});

export async function savePrivateJournalEntry(_previousState, formData) {
  const user = await requireClient();
  const parsed = journalEntrySchema.safeParse({
    title: formData.get("title"),
    content: formData.get("content"),
  });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }

  await prisma.journalEntry.create({
    data: {
      clientId: user.id,
      title: parsed.data.title || null,
      content: parsed.data.content,
    },
  });

  revalidatePath("/dashboard", "page");
  return { ok: true, error: null };
}
