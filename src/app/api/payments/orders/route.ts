import { NextResponse } from "next/server";
import { z } from "zod";
import crypto from "crypto";
import { db } from "@/lib/db";
import { requireAuth, logActivity } from "@/lib/rbac";

const createOrderSchema = z.object({
  productId: z.string().min(1),
  methodCode: z.enum(["CARD", "BANK_TRANSFER", "CRYPTO"]),
  receiptUrl: z.string().max(250000).optional(),
  senderNote: z.string().max(300).optional(),
  cryptoNetwork: z.enum(["TRC20", "ERC20", "SOL"]).optional(),
  cryptoCoin: z.enum(["USDT", "USDC"]).optional(),
  txHash: z.string().max(120).optional(),
});

export async function GET() {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const orders = await db.order.findMany({
    where: { userId: auth.user.id },
    orderBy: { createdAt: "desc" },
    include: {
      items: { include: { product: true } },
      payments: {
        include: {
          paymentMethod: true,
          bankTransfer: true,
          cryptoTxn: true,
        },
      },
    },
  });

  return NextResponse.json({ orders });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await req.json().catch(() => null);
  const parsed = createOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Geçersiz sipariş verisi." }, { status: 400 });
  }

  const [product, method] = await Promise.all([
    db.product.findUnique({ where: { id: parsed.data.productId } }),
    db.paymentMethod.findUnique({ where: { code: parsed.data.methodCode } }),
  ]);

  if (!product || !product.isActive) {
    return NextResponse.json({ error: "Ürün bulunamadı veya satışta değil." }, { status: 404 });
  }
  if (!method || !method.isActive) {
    return NextResponse.json({ error: "Seçilen ödeme yöntemi aktif değil." }, { status: 400 });
  }

  const paymentMode = process.env.PAYMENT_MODE === "live" ? "live" : "test";
  if (
    paymentMode === "live" &&
    parsed.data.methodCode === "CARD" &&
    !process.env.IYZICO_SECRET_KEY
  ) {
    return NextResponse.json(
      { error: "Canlı kart ödeme sağlayıcı anahtarları yapılandırılmamış." },
      { status: 503 }
    );
  }

  const orderNo = "ORD-" + crypto.randomBytes(4).toString("hex").toUpperCase();
  const invoiceNo = "INV-" + crypto.randomBytes(3).toString("hex").toUpperCase();

  const order = await db.order.create({
    data: {
      orderNo,
      userId: auth.user.id,
      totalAmount: product.price,
      currency: product.currency,
      status: "PENDING",
      items: {
        create: {
          productId: product.id,
          quantity: 1,
          unitPrice: product.price,
        },
      },
    },
  });

  const payment = await db.payment.create({
    data: {
      orderId: order.id,
      userId: auth.user.id,
      paymentMethodId: method.id,
      amount: product.price,
      currency: product.currency,
      status: "PENDING",
      environment: paymentMode,
      invoiceNo,
      providerRef: "REF-" + crypto.randomBytes(4).toString("hex").toUpperCase(),
    },
  });

  if (parsed.data.methodCode === "BANK_TRANSFER") {
    let iban = "TR00 0000 0000 0000 0000 0000 00";
    let recipientName = "PusulaKoç Eğitim Teknolojileri";
    try {
      const cfg = JSON.parse(method.configJson ?? "{}");
      if (cfg.iban) iban = cfg.iban;
      if (cfg.recipient) recipientName = cfg.recipient;
    } catch {}

    await db.bankTransfer.create({
      data: {
        paymentId: payment.id,
        userId: auth.user.id,
        referenceCode: "PK-HVL-" + crypto.randomBytes(3).toString("hex").toUpperCase(),
        iban,
        recipientName,
        receiptUrl: parsed.data.receiptUrl || null,
        senderNote: parsed.data.senderNote || null,
        reviewStatus: "PENDING",
      },
    });
  }

  if (parsed.data.methodCode === "CRYPTO") {
    const net = parsed.data.cryptoNetwork ?? "TRC20";
    const coin = parsed.data.cryptoCoin ?? "USDT";
    const walletMap: Record<string, string> = {
      TRC20: "TTestPusulaKocWalletAddressTRC20DemoOnly",
      ERC20: "0x0000000000000000000000000000PusulaTestERC20",
      SOL: "So1anaPusulaKocTestWalletAddressDemoOnly",
    };

    await db.cryptoTransaction.create({
      data: {
        paymentId: payment.id,
        userId: auth.user.id,
        network: net,
        coin,
        amountCrypto: (product.price / 35).toFixed(2),
        walletAddress: walletMap[net] ?? walletMap.TRC20,
        txHash: parsed.data.txHash || null,
        status: parsed.data.txHash ? "CONFIRMING" : "AWAITING_PAYMENT",
      },
    });
  }

  await logActivity({
    userId: auth.user.id,
    action: "ORDER_CREATED",
    entity: "Order",
    entityId: order.id,
    meta: { orderNo, method: parsed.data.methodCode, environment: paymentMode },
  });

  const fullOrder = await db.order.findUnique({
    where: { id: order.id },
    include: {
      items: { include: { product: true } },
      payments: { include: { paymentMethod: true, bankTransfer: true, cryptoTxn: true } },
    },
  });

  return NextResponse.json({ ok: true, order: fullOrder });
}
