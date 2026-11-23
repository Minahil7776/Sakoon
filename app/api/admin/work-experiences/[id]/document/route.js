import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { createWorkExperienceDocumentLink } from "@/lib/work-experience-documents";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(_req, { params }) {
  await requireAdmin();
  const { id } = await params;
  if (!UUID.test(id)) return NextResponse.json({ error: "Invalid work experience." }, { status: 400 });

  const experience = await prisma.workExperience.findUnique({
    where: { id },
    select: { documentPath: true },
  });
  if (!experience?.documentPath)
    return NextResponse.json({ error: "Document not found." }, { status: 404 });

  const link = await createWorkExperienceDocumentLink(experience.documentPath);
  if (link.error) return NextResponse.json({ error: link.error }, { status: link.status });
  return NextResponse.redirect(link.url, { headers: { "Cache-Control": "no-store" } });
}
