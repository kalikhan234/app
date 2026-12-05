import { db } from "@/lib/db";

export async function audit(params: {
  actorId?: string | null;
  actorEmail?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
  ipHash?: string | null;
}): Promise<void> {
  await db.auditLog.create({
    data: {
      actorId: params.actorId ?? null,
      actorEmail: params.actorEmail ?? null,
      action: params.action,
      entityType: params.entityType,
      entityId: params.entityId ?? null,
      metadata: JSON.stringify(params.metadata ?? {}),
      ipHash: params.ipHash ?? null,
    },
  });
}

export async function recentAudit(limit = 20) {
  return db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: limit });
}
