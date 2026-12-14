import { NextResponse } from "next/server";
import crypto from "crypto";
import { db } from "@/lib/db";
import { forgotPasswordSchema } from "@/lib/validators";
import { checkRateLimit, getClientIp } from "@/lib/rate-limit";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  if (!checkRateLimit(`forgot:${ip}`, 8, 60_000)) {
    return NextResponse.json({ error: "Çok fazla istek. Lütfen bekleyin." }, { status: 429 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Geçersiz istek." }, { status: 400 });
  }

  const parsed = forgotPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Geçersiz e-posta." },
      { status: 400 }
    );
  }

  const user = await db.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true },
  });

  if (!user) {
    return NextResponse.json({
      ok: true,
      message: "Eğer bu e-posta kayıtlıysa şifre sıfırlama bağlantısı hazırlandı.",
    });
  }

  const resetToken = crypto.randomBytes(24).toString("hex");
  const resetTokenExpiry = new Date(Date.now() + 60 * 60 * 1000);

  await db.user.update({
    where: { id: user.id },
    data: { resetToken, resetTokenExpiry },
  });

  return NextResponse.json({
    ok: true,
    message: "Şifre sıfırlama bağlantısı oluşturuldu.",
    // SMTP sunucusu yapılandırılmadığında geliştirme/test akışı için döndürülür
    devResetUrl: process.env.NODE_ENV !== "production" ? `/sifre-sifirla?token=${resetToken}` : undefined,
  });
}
