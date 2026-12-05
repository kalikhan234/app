import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { processQueue } from "@/lib/queue";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Manually drain the outbound queue (bounded per call). */
export async function POST() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "برای ادامه باید وارد شوید." } }, { status: 401 });

  const result = await processQueue(25);
  return NextResponse.json({ ok: true, data: result });
}
