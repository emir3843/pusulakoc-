import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    const body = await req.json();
    const eventType = typeof body?.eventType === "string" ? body.eventType.slice(0, 64) : "";
    if (!eventType) {
      return NextResponse.json({ error: "eventType gerekli" }, { status: 400 });
    }
    const durationMs =
      typeof body?.durationMs === "number" && Number.isFinite(body.durationMs)
        ? Math.max(0, Math.min(3_600_000, Math.round(body.durationMs)))
        : 0;
    const metadataJson =
      body?.metadata && typeof body.metadata === "object"
        ? JSON.stringify(body.metadata).slice(0, 2000)
        : null;

    await db.hciTelemetryEvent.create({
      data: {
        userId: user?.id ?? null,
        eventType,
        durationMs,
        metadataJson,
      },
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
