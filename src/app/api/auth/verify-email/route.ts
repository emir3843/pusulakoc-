import { NextResponse } from "next/server";
import crypto from "crypto";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { logActivity } from "@/lib/rbac";

export async function POST(req: Request) {
  let body: { token?: string; resend?: boolean } = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  // Yeni doğrulama kodu oluşturma isteği
  if (body.resend) {
    const current = await getCurrentUser();
    if (!current) {
      return NextResponse.json({ error: "Oturum açmanız gerekiyor." }, { status: 401 });
    }
    const verifyToken = crypto.randomBytes(24).toString("hex");
    await db.user.update({
      where: { id: current.id },
      data: { verifyToken },
    });
    return NextResponse.json({
      ok: true,
      verifyUrl: `/eposta-dogrula?token=${verifyToken}`,
    });
  }

  if (!body.token || body.token.length < 10) {
    return NextResponse.json({ error: "Geçersiz doğrulama kodu." }, { status: 400 });
  }

  const user = await db.user.findFirst({
    where: { verifyToken: body.token },
    select: { id: true, email: true },
  });

  if (!user) {
    return NextResponse.json(
      { error: "Doğrulama bağlantısı geçersiz veya daha önce kullanılmış." },
      { status: 400 }
    );
  }

  await db.user.update({
    where: { id: user.id },
    data: { emailVerifiedAt: new Date(), verifyToken: null },
  });

  await logActivity({
    userId: user.id,
    action: "AUTH_EMAIL_VERIFIED",
    entity: "User",
    entityId: user.id,
  });

  return NextResponse.json({ ok: true, message: "E-posta adresiniz başarıyla doğrulandı." });
}
