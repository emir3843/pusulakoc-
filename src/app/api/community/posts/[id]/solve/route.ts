import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/rbac";

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { id: postId } = await context.params;
  const body = await req.json().catch(() => ({}));
  const commentId = typeof body.commentId === "string" ? body.commentId : null;

  const post = await db.communityPost.findUnique({ where: { id: postId } });
  if (!post) return NextResponse.json({ error: "Gönderi bulunamadı." }, { status: 404 });
  if (post.authorId !== auth.user.id) {
    return NextResponse.json({ error: "Yalnızca soru sahibi çözüldü olarak işaretleyebilir." }, { status: 403 });
  }

  await db.communityPost.update({
    where: { id: postId },
    data: {
      isSolved: true,
      bestAnswerId: commentId,
    },
  });

  if (commentId) {
    const comment = await db.postComment.findUnique({ where: { id: commentId } });
    if (comment && comment.authorId !== auth.user.id) {
      const badge = await db.badge.findUnique({ where: { code: "YARDIMSEVER" } });
      if (badge) {
        await db.userBadge.upsert({
          where: { userId_badgeId: { userId: comment.authorId, badgeId: badge.id } },
          update: {},
          create: { userId: comment.authorId, badgeId: badge.id },
        });
      }
      await db.notification.create({
        data: {
          userId: comment.authorId,
          type: "ANSWER",
          title: "Cevabın En İyi Cevap seçildi!",
          body: `"${post.title}" sorusunda cevabın en iyi cevap olarak işaretlendi.`,
          link: `/topluluk?post=${postId}`,
        },
      });
    }
  }

  return NextResponse.json({ ok: true, isSolved: true, bestAnswerId: commentId });
}
