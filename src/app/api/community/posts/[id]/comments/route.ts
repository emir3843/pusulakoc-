import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/rbac";

const commentSchema = z.object({
  content: z.string().trim().min(2, "Yorum en az 2 karakter olmalıdır.").max(2000),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { id: postId } = await context.params;
  const post = await db.communityPost.findUnique({
    where: { id: postId },
    select: { id: true, authorId: true, title: true },
  });
  if (!post) return NextResponse.json({ error: "Gönderi bulunamadı." }, { status: 404 });

  const body = await req.json().catch(() => null);
  const parsed = commentSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Geçersiz yorum." },
      { status: 400 }
    );
  }

  const comment = await db.postComment.create({
    data: {
      postId,
      authorId: auth.user.id,
      content: parsed.data.content,
    },
    include: {
      author: {
        select: {
          id: true,
          username: true,
          profile: { select: { displayName: true } },
        },
      },
    },
  });

  if (post.authorId !== auth.user.id) {
    await db.notification.create({
      data: {
        userId: post.authorId,
        type: "COMMENT",
        title: "Gönderine yeni yanıt geldi",
        body: `"${post.title}" gönderine @${auth.user.username} yanıt yazdı.`,
        link: `/topluluk?post=${postId}`,
      },
    });
  }

  return NextResponse.json({ ok: true, comment });
}
