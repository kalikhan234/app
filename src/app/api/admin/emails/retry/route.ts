import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { retryJob } from "@/lib/queue";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Retry a failed job or every failed job of a batch. */
export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "برای ادامه باید وارد شوید." } }, { status: 401 });

  const body = (await request.json().catch(() => null)) as { jobId?: string; batchId?: string } | null;
  if (!body?.jobId && !body?.batchId) {
    return NextResponse.json({ ok: false, error: { code: "validation_failed", message: "چیزی برای تلاش دوباره نیست." } }, { status: 422 });
  }

  const jobs = body.jobId
    ? await db.emailJob.findMany({ where: { id: body.jobId } })
    : await db.emailJob.findMany({ where: { batchId: body.batchId, status: "failed" }, take: 50 });

  let sent = 0;
  let failed = 0;
  for (const job of jobs) {
    const result = await retryJob(job.id);
    sent += result.sent;
    failed += result.failed;
  }

  await writeAudit({ actor: user, action: "emails.retried", entity: "EmailJob", entityId: body.jobId ?? body.batchId ?? null, metadata: { jobs: jobs.length, sent, failed } });

  return NextResponse.json({ ok: true, data: { jobs: jobs.length, sent, failed } });
}
