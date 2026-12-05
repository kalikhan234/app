import { NextResponse } from "next/server";
import { cronAuthorized } from "@/lib/auth";
import { runSchedulerTick } from "@/lib/queue";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Scheduler entry point. Point an external cron (or platform scheduler) at
 * this route with the CRON_SECRET header; it fires due notifications and
 * drains the queue in small batches.
 */
export async function GET(request: Request) {
  if (!cronAuthorized(request.headers.get("x-cron-secret") ?? request.headers.get("authorization"))) {
    return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "کلید زمان‌بندی نامعتبر است." } }, { status: 401 });
  }
  const result = await runSchedulerTick();
  return NextResponse.json({ ok: true, data: result, at: new Date().toISOString() });
}

export const POST = GET;
