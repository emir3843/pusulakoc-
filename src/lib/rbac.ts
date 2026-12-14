import { db } from "./db";
import { getCurrentUser } from "./auth";

export async function requireAuth() {
  const user = await getCurrentUser();
  if (!user) {
    return { error: "Oturum açmanız gerekiyor.", status: 401 as const, user: null };
  }
  return { error: null, status: 200 as const, user };
}

export async function requireRole(allowedRoles: string[]) {
  const auth = await requireAuth();
  if (!auth.user) return auth;

  if (!allowedRoles.includes(auth.user.role.code)) {
    return { error: "Bu işlem için yetkiniz bulunmuyor.", status: 403 as const, user: null };
  }
  return auth;
}

export async function logActivity(params: {
  userId?: string | null;
  action: string;
  entity?: string;
  entityId?: string;
  meta?: Record<string, unknown>;
  ipAddress?: string;
}) {
  try {
    await db.activityLog.create({
      data: {
        userId: params.userId ?? null,
        action: params.action,
        entity: params.entity,
        entityId: params.entityId,
        metaJson: params.meta ? JSON.stringify(params.meta) : null,
        ipAddress: params.ipAddress,
      },
    });
  } catch {
    // Loglama hatası ana işlemi kesmemeli
  }
}
