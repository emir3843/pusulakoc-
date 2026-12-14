import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { requireAuth, logActivity } from "@/lib/rbac";
import { changePasswordSchema } from "@/lib/validators";

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (!auth.user) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Geçersiz istek." }, { status: 400 });
  }

  const parsed = changePasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Doğrulama hatası." },
      { status: 400 }
    );
  }

  const user = await db.user.findUnique({
    where: { id: auth.user.id },
    select: { passwordHash: true },
  });

  if (!user || !(await bcrypt.compare(parsed.data.currentPassword, user.passwordHash))) {
    return NextResponse.json({ error: "Mevcut şifreniz hatalı." }, { status: 403 });
  }

  const newHash = await bcrypt.hash(parsed.data.newPassword, 10);
  await db.user.update({
    where: { id: auth.user.id },
    data: { passwordHash: newHash },
  });

  await logActivity({
    userId: auth.user.id,
    action: "PASSWORD_CHANGED",
    entity: "User",
    entityId: auth.user.id,
  });

  return NextResponse.json({ ok: true, message: "Şifreniz başarıyla değiştirildi." });
}
