import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/admin";
import { createQualificationDocumentLink } from "@/lib/qualification-documents";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function GET(_req, { params }) {
  await requireAdmin();
  const { id } = await params;
  if (!UUID.test(id)) return NextResponse.json({ error: "Invalid qualification." }, { status: 400 });
  const qualification = await prisma.qualification.findUnique({
    where: { id },
    select: { documentPath: true },
  });
  if (!qualification?.documentPath)
    return NextResponse.json({ error: "Document not found." }, { status: 404 });

  const link = await createQualificationDocumentLink(qualification.documentPath);
  if (link.error) return NextResponse.json({ error: link.error }, { status: link.status });
  return NextResponse.redirect(link.url, { headers: { "Cache-Control": "no-store" } });
}
