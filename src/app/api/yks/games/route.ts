import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireAuth } from "@/lib/rbac";

const scoreSchema = z.object({
  mode: z.enum(["SPRINT", "FLASHCARD"]).default("SPRINT"),
  score: z.number().int().min(0).max(10000),
  bestStreak: z.number().int().min(0).max(500),
});

export async function GET() {
  const rows = await db.yksGameScore.findMany({
    orderBy: [{ bestStreak: "desc" }, { score: "desc" }, { createdAt: "desc" }],
    take: 25,
    include: {
      user: {
        select: {
          id: true,
          username: true,
          profile: { select: { displayName: true } },
        },
      },
    },
  });

  // Her kullanicinin en yuksek seri ve skorunu tekil goster
  const seen = new Set<string>();
  const leaderboard: Array<{
    userId: string;
    username: string;
    displayName: string;
    bestStreak: number;
    score: number;
    mode: string;
  }> = [];

  for (const r of rows) {
    if (seen.has(r.userId)) continue;
    seen.add(r.userId);
    leaderboard.push({
      userId: r.userId,
      username: r.user.username,
      displayName: r.user.profile?.displayName ?? r.user.username,
      bestStreak: r.bestStreak,
      score: r.score,
      mode: r.mode,
    });
    if (leaderboard.length >= 10) break;
  }

  return NextResponse.json({ leaderboard });
}

export async function POST(req: Request) {
  const auth = await requireAuth();
  if (!auth.user) return NextResponse.json({ error: auth.error }, { status: auth.status });

  const body = await req.json().catch(() => null);
  const parsed = scoreSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Geçersiz skor verisi." }, { status: 400 });
  }

  const record = await db.yksGameScore.create({
    data: {
      userId: auth.user.id,
      mode: parsed.data.mode,
      score: parsed.data.score,
      bestStreak: parsed.data.bestStreak,
    },
  });

  return NextResponse.json({ ok: true, record });
}
