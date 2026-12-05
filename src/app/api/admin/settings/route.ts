import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { writeAudit } from "@/lib/audit";
import { setSettings, SETTING_DEFAULTS } from "@/lib/settings";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function PATCH(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ ok: false, error: { code: "unauthorized", message: "Sign in required." } }, { status: 401 });

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ ok: false, error: { code: "validation_failed", message: "Nothing to update." } }, { status: 422 });

  const values: Record<string, string> = {};
  for (const [key, value] of Object.entries(body)) {
    if (!(key in SETTING_DEFAULTS)) continue;
    if (typeof value !== "string" && typeof value !== "number") continue;
    values[key] = String(value).slice(0, 500);
  }
  if (Object.keys(values).length === 0) {
    return NextResponse.json({ ok: false, error: { code: "validation_failed", message: "No recognised settings supplied." } }, { status: 422 });
  }

  await setSettings(values);
  await writeAudit({ actor: user, action: "settings.updated", entity: "AppSetting", metadata: { keys: Object.keys(values) } });
  return NextResponse.json({ ok: true, data: { updated: Object.keys(values).length } });
}
