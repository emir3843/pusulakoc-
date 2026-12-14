import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireRole, logActivity } from "@/lib/rbac";

const ADMIN_ROLES = ["SUPER_ADMIN", "ADMIN", "MODERATOR", "SUPPORT"];

export async function POST(req: Request) {
  const auth = await requireRole(ADMIN_ROLES);
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await req.json().catch(() => null);
  const action = body?.action as string | undefined;
  const roleCode = auth.user.role.code;

  if (!action) return NextResponse.json({ error: "İşlem türü belirtilmedi." }, { status: 400 });

  if (action === "SUSPEND_USER") {
    if (!["SUPER_ADMIN", "ADMIN", "MODERATOR"].includes(roleCode)) {
      return NextResponse.json({ error: "Yetkiniz yok." }, { status: 403 });
    }
    const { userId, isSuspended } = body;
    await db.user.update({ where: { id: userId }, data: { isSuspended: Boolean(isSuspended) } });
    await logActivity({
      userId: auth.user.id,
      action: isSuspended ? "ADMIN_SUSPEND_USER" : "ADMIN_UNSUSPEND_USER",
      entity: "User",
      entityId: userId,
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "CHANGE_ROLE") {
    if (!["SUPER_ADMIN", "ADMIN"].includes(roleCode)) {
      return NextResponse.json({ error: "Rol değiştirme yetkiniz yok." }, { status: 403 });
    }
    const { userId, roleId } = body;
    await db.user.update({ where: { id: userId }, data: { roleId } });
    await logActivity({
      userId: auth.user.id,
      action: "ADMIN_CHANGE_ROLE",
      entity: "User",
      entityId: userId,
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "ASSIGN_MEMBERSHIP") {
    if (!["SUPER_ADMIN", "ADMIN"].includes(roleCode)) {
      return NextResponse.json({ error: "Üyelik atama yetkiniz yok." }, { status: 403 });
    }
    const { userId, membershipCode } = body;
    const membership = await db.membership.findUnique({ where: { code: membershipCode } });
    if (!membership) return NextResponse.json({ error: "Paket bulunamadı." }, { status: 404 });

    await db.subscription.updateMany({
      where: { userId, status: "ACTIVE" },
      data: { status: "EXPIRED" },
    });
    await db.subscription.create({
      data: {
        userId,
        membershipId: membership.id,
        status: "ACTIVE",
        expiresAt: membership.code === "FREE" ? null : new Date(Date.now() + 30 * 86_400_000),
      },
    });
    await logActivity({
      userId: auth.user.id,
      action: "ADMIN_ASSIGN_MEMBERSHIP",
      entity: "User",
      entityId: userId,
      meta: { membershipCode },
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "AWARD_BADGE") {
    if (!["SUPER_ADMIN", "ADMIN", "MODERATOR"].includes(roleCode)) {
      return NextResponse.json({ error: "Rozet verme yetkiniz yok." }, { status: 403 });
    }
    const { userId, badgeId } = body;
    await db.userBadge.upsert({
      where: { userId_badgeId: { userId, badgeId } },
      update: {},
      create: { userId, badgeId },
    });
    await logActivity({
      userId: auth.user.id,
      action: "ADMIN_AWARD_BADGE",
      entity: "User",
      entityId: userId,
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "REVIEW_TRANSFER") {
    if (!["SUPER_ADMIN", "ADMIN"].includes(roleCode)) {
      return NextResponse.json({ error: "Ödeme onayı için Admin yetkisi gerekir." }, { status: 403 });
    }
    const { transferId, approve } = body;
    const tr = await db.bankTransfer.findUnique({
      where: { id: transferId },
      include: {
        payment: { include: { order: { include: { items: { include: { product: true } } } } } },
      },
    });
    if (!tr) return NextResponse.json({ error: "Havale kaydı bulunamadı." }, { status: 404 });

    if (approve) {
      await db.$transaction([
        db.bankTransfer.update({ where: { id: transferId }, data: { reviewStatus: "APPROVED" } }),
        db.payment.update({ where: { id: tr.paymentId }, data: { status: "SUCCEEDED" } }),
        db.order.update({ where: { id: tr.payment.orderId }, data: { status: "PAID" } }),
      ]);

      for (const item of tr.payment.order.items) {
        if (item.product.membershipCode) {
          const membership = await db.membership.findUnique({
            where: { code: item.product.membershipCode },
          });
          if (membership) {
            await db.subscription.updateMany({
              where: { userId: tr.userId, status: "ACTIVE" },
              data: { status: "EXPIRED" },
            });
            await db.subscription.create({
              data: {
                userId: tr.userId,
                membershipId: membership.id,
                status: "ACTIVE",
                expiresAt: item.product.durationDays
                  ? new Date(Date.now() + item.product.durationDays * 86_400_000)
                  : null,
              },
            });
          }
        }
      }

      await db.notification.create({
        data: {
          userId: tr.userId,
          type: "PAYMENT",
          title: "Havale/EFT ödemen onaylandı!",
          body: `${tr.referenceCode} kodlu havalen onaylandı ve paket hakların tanımlandı.`,
          link: "/panel?tab=uyelik",
        },
      });
    } else {
      await db.$transaction([
        db.bankTransfer.update({ where: { id: transferId }, data: { reviewStatus: "REJECTED" } }),
        db.payment.update({ where: { id: tr.paymentId }, data: { status: "FAILED" } }),
        db.order.update({ where: { id: tr.payment.orderId }, data: { status: "FAILED" } }),
      ]);
    }

    await logActivity({
      userId: auth.user.id,
      action: approve ? "ADMIN_APPROVE_TRANSFER" : "ADMIN_REJECT_TRANSFER",
      entity: "BankTransfer",
      entityId: transferId,
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "REFUND_ORDER") {
    if (!["SUPER_ADMIN", "ADMIN"].includes(roleCode)) {
      return NextResponse.json({ error: "Yetkiniz yok." }, { status: 403 });
    }
    const { orderId } = body;
    await db.$transaction([
      db.order.update({ where: { id: orderId }, data: { status: "REFUNDED" } }),
      db.payment.updateMany({ where: { orderId }, data: { status: "REFUNDED" } }),
    ]);
    await logActivity({
      userId: auth.user.id,
      action: "ADMIN_REFUND_ORDER",
      entity: "Order",
      entityId: orderId,
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "MODERATE_POST") {
    if (!["SUPER_ADMIN", "ADMIN", "MODERATOR"].includes(roleCode)) {
      return NextResponse.json({ error: "Yetkiniz yok." }, { status: 403 });
    }
    const { postId, op } = body; // PIN | HIDE | DELETE
    if (op === "DELETE") {
      await db.communityPost.delete({ where: { id: postId } });
    } else if (op === "PIN") {
      const p = await db.communityPost.findUnique({ where: { id: postId } });
      if (p) await db.communityPost.update({ where: { id: postId }, data: { isPinned: !p.isPinned } });
    } else if (op === "HIDE") {
      const p = await db.communityPost.findUnique({ where: { id: postId } });
      if (p) await db.communityPost.update({ where: { id: postId }, data: { isHidden: !p.isHidden } });
    }
    await logActivity({
      userId: auth.user.id,
      action: `ADMIN_POST_${op}`,
      entity: "CommunityPost",
      entityId: postId,
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "MODERATE_REPORT") {
    if (!["SUPER_ADMIN", "ADMIN", "MODERATOR"].includes(roleCode)) {
      return NextResponse.json({ error: "Yetkiniz yok." }, { status: 403 });
    }
    const { reportId, status, hideTarget } = body;
    const rep = await db.report.update({
      where: { id: reportId },
      data: { status: status ?? "ACTION_TAKEN" },
    });
    if (hideTarget && rep.targetType === "POST") {
      await db.communityPost.updateMany({ where: { id: rep.targetId }, data: { isHidden: true } });
    }
    if (hideTarget && rep.targetType === "COMMENT") {
      await db.postComment.updateMany({ where: { id: rep.targetId }, data: { isHidden: true } });
    }
    await logActivity({
      userId: auth.user.id,
      action: "ADMIN_MODERATE_REPORT",
      entity: "Report",
      entityId: reportId,
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "REPLY_TICKET") {
    if (!["SUPER_ADMIN", "ADMIN", "SUPPORT"].includes(roleCode)) {
      return NextResponse.json({ error: "Destek yanıtlama yetkiniz yok." }, { status: 403 });
    }
    const { ticketId, content, status } = body;
    const ticket = await db.supportTicket.findUnique({ where: { id: ticketId } });
    if (!ticket) return NextResponse.json({ error: "Talep bulunamadı." }, { status: 404 });

    if (String(content ?? "").trim()) {
      await db.supportMessage.create({
        data: {
          ticketId,
          senderId: auth.user.id,
          content: String(content).trim(),
          isStaff: true,
        },
      });
    }
    await db.supportTicket.update({
      where: { id: ticketId },
      data: {
        status: status ?? "ANSWERED",
        assignedToId: auth.user.id,
      },
    });
    await db.notification.create({
      data: {
        userId: ticket.userId,
        type: "SUPPORT",
        title: `Destek talebin yanıtlandı (${ticket.ticketNo})`,
        body: `"${ticket.subject}" talebine yönetici/destek ekibi yanıt verdi.`,
        link: "/panel?tab=destek",
      },
    });
    await logActivity({
      userId: auth.user.id,
      action: "ADMIN_REPLY_TICKET",
      entity: "SupportTicket",
      entityId: ticketId,
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "UPDATE_MEMBERSHIP") {
    if (!["SUPER_ADMIN", "ADMIN"].includes(roleCode)) {
      return NextResponse.json({ error: "Yetkiniz yok." }, { status: 403 });
    }
    const { id, monthlyPrice, aiDailyLimit, postDailyLimit } = body;
    await db.membership.update({
      where: { id },
      data: {
        monthlyPrice: Number(monthlyPrice),
        aiDailyLimit: Number(aiDailyLimit),
        postDailyLimit: Number(postDailyLimit),
      },
    });
    await logActivity({
      userId: auth.user.id,
      action: "ADMIN_UPDATE_MEMBERSHIP",
      entity: "Membership",
      entityId: id,
    });
    return NextResponse.json({ ok: true });
  }

  if (action === "CREATE_PRODUCT") {
    if (!["SUPER_ADMIN", "ADMIN"].includes(roleCode)) {
      return NextResponse.json({ error: "Yetkiniz yok." }, { status: 403 });
    }
    const { name, slug, description, category, price } = body;
    const product = await db.product.create({
      data: {
        name,
        slug,
        description,
        category: category ?? "CONTENT",
        price: Number(price),
      },
    });
    await logActivity({
      userId: auth.user.id,
      action: "ADMIN_CREATE_PRODUCT",
      entity: "Product",
      entityId: product.id,
    });
    return NextResponse.json({ ok: true, product });
  }

  if (action === "TOGGLE_PRODUCT") {
    if (!["SUPER_ADMIN", "ADMIN"].includes(roleCode)) {
      return NextResponse.json({ error: "Yetkiniz yok." }, { status: 403 });
    }
    const { productId, isActive } = body;
    await db.product.update({ where: { id: productId }, data: { isActive: Boolean(isActive) } });
    return NextResponse.json({ ok: true });
  }

  if (action === "UPDATE_SETTING") {
    if (!["SUPER_ADMIN", "ADMIN"].includes(roleCode)) {
      return NextResponse.json({ error: "Ayar değiştirme yetkiniz yok." }, { status: 403 });
    }
    const { key, value } = body;
    await db.platformSetting.upsert({
      where: { key },
      update: { value: String(value) },
      create: { key, value: String(value) },
    });
    await logActivity({
      userId: auth.user.id,
      action: "ADMIN_UPDATE_SETTING",
      entity: "PlatformSetting",
      entityId: key,
    });
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Bilinmeyen admin işlemi." }, { status: 400 });
}
