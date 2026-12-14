import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAuth, logActivity } from "@/lib/rbac";

const editSchema = z.object({
  title: z.string().trim().min(4).max(140).optional(),
  content: z.string().trim().min(10).max(4000).optional(),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { id } = await context.params;
  const post = await db.communityPost.findUnique({ where: { id } });
  if (!post) return NextResponse.json({ error: "Gönderi bulunamadı." }, { status: 404 });

  const isMod = ["SUPER_ADMIN", "ADMIN", "MODERATOR"].includes(auth.user.role.code);
  if (post.authorId !== auth.user.id && !isMod) {
    return NextResponse.json({ error: "Yetkiniz yok." }, { status: 403 });
  }

  const body = await req.json().catch(() => null);
  const parsed = editSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Geçersiz veri." }, { status: 400 });

  const updated = await db.communityPost.update({
    where: { id },
    data: {
      title: parsed.data.title ?? post.title,
      content: parsed.data.content ?? post.content,
    },
  });

  return NextResponse.json({ ok: true, post: updated });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { id } = await context.params;
  const post = await db.communityPost.findUnique({ where: { id } });
  if (!post) return NextResponse.json({ error: "Gönderi bulunamadı." }, { status: 404 });

  const isMod = ["SUPER_ADMIN", "ADMIN", "MODERATOR"].includes(auth.user.role.code);
  if (post.authorId !== auth.user.id && !isMod) {
    return NextResponse.json({ error: "Yetkiniz yok." }, { status: 403 });
  }

  await db.communityPost.delete({ where: { id } });
  await logActivity({
    userId: auth.user.id,
    action: "COMMUNITY_POST_DELETED",
    entity: "CommunityPost",
    entityId: id,
  });

  return NextResponse.json({ ok: true });
}
