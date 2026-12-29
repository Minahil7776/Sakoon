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

const journalEntryUpdateSchema = journalEntrySchema.extend({
  id: z.string().uuid("This note could not be updated."),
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
  revalidatePath("/dashboard/journal", "page");
  return { ok: true, error: null };
}

export async function updatePrivateJournalEntry(_previousState, formData) {
  const user = await requireClient();
  const parsed = journalEntryUpdateSchema.safeParse({
    id: formData.get("id"),
    title: formData.get("title"),
    content: formData.get("content"),
  });

  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0].message };
  }

  const result = await prisma.journalEntry.updateMany({
    where: { id: parsed.data.id, clientId: user.id },
    data: {
      title: parsed.data.title || null,
      content: parsed.data.content,
    },
  });

  if (result.count !== 1) {
    return { ok: false, error: "This note could not be found or updated." };
  }

  revalidatePath("/dashboard/journal", "page");
  return { ok: true, error: null };
}
