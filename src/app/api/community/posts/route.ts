import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAuth, logActivity } from "@/lib/rbac";

const createPostSchema = z.object({
  title: z.string().trim().min(4, "Başlık en az 4 karakter olmalıdır.").max(140),
  content: z.string().trim().min(10, "Açıklama en az 10 karakter olmalıdır.").max(4000),
  category: z.enum(["YKS_STRATEJI", "SORU_COZUM", "KAYNAK_ONERI", "MOTIVASYON", "YAPAY_ZEKA"]),
  postType: z.enum(["DISCUSSION", "QUESTION"]).default("DISCUSSION"),
  imageUrl: z.string().trim().max(200000).optional().default(""),
});

async function awardBadgeIfEligible(userId: string, badgeCode: string) {
  const badge = await db.badge.findUnique({ where: { code: badgeCode } });
  if (!badge) return;
  await db.userBadge.upsert({
    where: { userId_badgeId: { userId, badgeId: badge.id } },
    update: {},
    create: { userId, badgeId: badge.id },
  });
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() ?? "";
  const category = searchParams.get("category") ?? "";
  const filter = searchParams.get("filter") ?? "recent"; // recent | popular | unanswered

  const where: Record<string, unknown> = { isHidden: false };
  if (category) where.category = category;
  if (filter === "unanswered") {
    where.postType = "QUESTION";
    where.isSolved = false;
  }
  if (q) {
    where.OR = [
      { title: { contains: q } },
      { content: { contains: q } },
    ];
  }

  const orderBy =
    filter === "popular"
      ? [{ likes: { _count: "desc" as const } }, { createdAt: "desc" as const }]
      : [{ isPinned: "desc" as const }, { createdAt: "desc" as const }];

  const posts = await db.communityPost.findMany({
    where,
    orderBy,
    take: 40,
    include: {
      author: {
        select: {
          id: true,
          username: true,
          profile: { select: { displayName: true, avatarUrl: true } },
        },
      },
      comments: {
        where: { isHidden: false },
        orderBy: { createdAt: "asc" },
        include: {
          author: {
            select: {
              id: true,
              username: true,
              profile: { select: { displayName: true } },
            },
          },
        },
      },
      _count: { select: { likes: true, bookmarks: true, comments: true } },
    },
  });

  return NextResponse.json({ posts });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await req.json().catch(() => null);
  const parsed = createPostSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Geçersiz gönderi verisi." },
      { status: 400 }
    );
  }

  const sub = await db.subscription.findFirst({
    where: { userId: auth.user.id, status: "ACTIVE" },
    orderBy: { createdAt: "desc" },
    include: { membership: true },
  });
  const dailyLimit = sub?.membership.postDailyLimit ?? 5;

  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  const todayPosts = await db.communityPost.count({
    where: { authorId: auth.user.id, createdAt: { gte: startOfDay } },
  });

  if (todayPosts >= dailyLimit) {
    return NextResponse.json(
      { error: `Günlük gönderi limitinize (${dailyLimit}) ulaştınız.` },
      { status: 429 }
    );
  }

  const post = await db.communityPost.create({
    data: {
      authorId: auth.user.id,
      title: parsed.data.title,
      content: parsed.data.content,
      category: parsed.data.category,
      postType: parsed.data.postType,
      imageUrl: parsed.data.imageUrl || null,
    },
  });

  await awardBadgeIfEligible(auth.user.id, "ILK_KATKI");
  await logActivity({
    userId: auth.user.id,
    action: "COMMUNITY_POST_CREATED",
    entity: "CommunityPost",
    entityId: post.id,
  });

  return NextResponse.json({ ok: true, post });
}
