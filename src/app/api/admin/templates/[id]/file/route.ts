import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Private template artwork preview for signed-in administrators. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const { id } = await params;
  const template = await db.certificateTemplate.findUnique({ where: { id }, select: { fileBytes: true, fileType: true } });
  if (!template) return new Response("Not found", { status: 404 });

  const contentType = template.fileType === "pdf" ? "application/pdf" : `image/${template.fileType}`;
  return new Response(new Uint8Array(template.fileBytes), {
    headers: { "Content-Type": contentType, "Cache-Control": "private, max-age=60" },
  });
}
