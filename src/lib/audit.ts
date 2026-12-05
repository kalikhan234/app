import { db } from "@/lib/db";
import type { SessionUser } from "@/lib/auth";

type AuditInput = {
  actor: SessionUser | null;
  action: string;
  entity: string;
  entityId?: string | null;
  metadata?: Record<string, unknown>;
};

/** Every sensitive admin action is recorded (FR-F11). */
export async function writeAudit({ actor, action, entity, entityId, metadata }: AuditInput): Promise<void> {
  try {
    await db.auditLog.create({
      data: {
        actorId: actor?.id ?? null,
        actorEmail: actor?.email ?? "system",
        action,
        entityType: entity,
        entityId: entityId ?? null,
        metadata: JSON.stringify(metadata ?? {}),
      },
    });
  } catch {
    // Audit failures must never break the primary action.
  }
}
