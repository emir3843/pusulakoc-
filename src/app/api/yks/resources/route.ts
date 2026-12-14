import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/rbac";

const resourceSchema = z.object({
  title: z.string().trim().min(2).max(120),
  publisher: z.string().trim().min(2).max(80),
  category: z.enum(["MEB_KITAP", "UC_ADIM", "DORT_DORTLUK", "DENEME", "OZEL"]).default("OZEL"),
  subject: z.string().trim().min(2).max(60),
  totalPages: z.number().int().min(0).max(5000).default(0),
  notes: z.string().trim().max(300).optional(),
});

export async function GET() {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const resources = await db.yksResource.findMany({
    where: { userId: auth.user.id },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ resources });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await req.json().catch(() => null);
  const parsed = resourceSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Geçersiz kaynak bilgisi." }, { status: 400 });
  }

  const resource = await db.yksResource.create({
    data: {
      userId: auth.user.id,
      title: parsed.data.title,
      publisher: parsed.data.publisher,
      category: parsed.data.category,
      subject: parsed.data.subject,
      totalPages: parsed.data.totalPages,
      notes: parsed.data.notes ?? null,
    },
  });

  return NextResponse.json({ ok: true, resource });
}
