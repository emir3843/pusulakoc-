import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/rbac";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const { id: postId } = await context.params;
  const existing = await db.postLike.findUnique({
    where: { userId_postId: { userId: auth.user.id, postId } },
  });

  if (existing) {
    await db.postLike.delete({
      where: { userId_postId: { userId: auth.user.id, postId } },
    });
    return NextResponse.json({ ok: true, liked: false });
  }

  await db.postLike.create({
    data: { userId: auth.user.id, postId },
  });
  return NextResponse.json({ ok: true, liked: true });
}
