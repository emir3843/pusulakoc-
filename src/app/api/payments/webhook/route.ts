import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { logActivity } from "@/lib/rbac";

/**
 * Sunucu tarafı ödeme sağlayıcı webhook doğrulama uç noktası.
 * Canlı ortamda IYZICO_WEBHOOK_SECRET / CRYPTO_WEBHOOK_SECRET doğrulaması zorunludur.
 */
export async function POST(req: Request) {
  const secret = req.headers.get("x-webhook-secret") ?? "";
  const isLive = process.env.PAYMENT_MODE === "live";

  if (isLive) {
    const expected = process.env.IYZICO_WEBHOOK_SECRET || process.env.CRYPTO_WEBHOOK_SECRET;
    if (!expected || secret !== expected) {
      return NextResponse.json({ error: "Geçersiz webhook imzası." }, { status: 401 });
    }
  } else {
    // Test modunda yalnizca localhost / gelistirme imzasi kabul edilir
    if (secret !== "test-webhook-secret" && secret !== process.env.AUTH_SECRET) {
      return NextResponse.json({ error: "Test webhook imzası geçersiz." }, { status: 401 });
    }
  }

  const body = await req.json().catch(() => null);
  const paymentId = body?.paymentId;
  const status = body?.status; // SUCCEEDED | FAILED

  if (!paymentId || !["SUCCEEDED", "FAILED"].includes(status)) {
    return NextResponse.json({ error: "Eksik webhook yükü." }, { status: 400 });
  }

  const payment = await db.payment.findUnique({
    where: { id: paymentId },
    include: {
      order: { include: { items: { include: { product: true } } } },
    },
  });

  if (!payment) return NextResponse.json({ error: "Ödeme bulunamadı." }, { status: 404 });
  if (payment.status === "SUCCEEDED") {
    return NextResponse.json({ ok: true, message: "Zaten işlendi." });
  }

  if (status === "FAILED") {
    await db.$transaction([
      db.payment.update({ where: { id: payment.id }, data: { status: "FAILED" } }),
      db.order.update({ where: { id: payment.orderId }, data: { status: "FAILED" } }),
    ]);
    return NextResponse.json({ ok: true, status: "FAILED" });
  }

  // Basarili odeme -> siparisi kapat ve uyelik/urun haklarini tanimla
  await db.$transaction([
    db.payment.update({ where: { id: payment.id }, data: { status: "SUCCEEDED" } }),
    db.order.update({ where: { id: payment.orderId }, data: { status: "PAID" } }),
  ]);

  for (const item of payment.order.items) {
    if (item.product.membershipCode) {
      const membership = await db.membership.findUnique({
        where: { code: item.product.membershipCode },
      });
      if (membership) {
        await db.subscription.updateMany({
          where: { userId: payment.userId, status: "ACTIVE" },
          data: { status: "EXPIRED" },
        });
        const expiresAt = item.product.durationDays
          ? new Date(Date.now() + item.product.durationDays * 86_400_000)
          : null;
        await db.subscription.create({
          data: {
            userId: payment.userId,
            membershipId: membership.id,
            status: "ACTIVE",
            expiresAt,
          },
        });
      }
    }
  }

  await db.notification.create({
    data: {
      userId: payment.userId,
      type: "PAYMENT",
      title: "Ödemen onaylandı!",
      body: `${payment.order.orderNo} numaralı siparişin (${payment.amount} ${payment.currency}) tamamlandı.`,
      link: "/panel?tab=odemeler",
    },
  });

  await logActivity({
    userId: payment.userId,
    action: "PAYMENT_SUCCEEDED_WEBHOOK",
    entity: "Payment",
    entityId: payment.id,
  });

  return NextResponse.json({ ok: true, status: "SUCCEEDED" });
}
