import Link from "next/link";
import { Badge, Card, CardHeader, EmptyState } from "@/components/ui/kit";
import { TemplateEditor } from "@/components/admin/template-editor";
import { TemplateUpload } from "@/components/admin/template-upload";
import { db } from "@/lib/db";
import { parseFields } from "@/lib/certificates/fields";
import { faDateTime, faNum } from "@/lib/fa";

export const dynamic = "force-dynamic";

export const metadata = { title: "قالب گواهی‌نامه" };

export default async function TemplatesPage({
  searchParams,
}: {
  searchParams: Promise<{ templateId?: string }>;
}) {
  const { templateId } = await searchParams;
  const templates = await db.certificateTemplate.findMany({
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    include: { versions: { orderBy: { version: "desc" }, take: 1 } },
  });

  const selected = templates.find((template) => template.id === templateId) ?? templates[0];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[22px] font-bold text-ink">قالب گواهی‌نامه</h1>
        <p className="mt-1 max-w-2xl text-[13px] leading-[1.9] text-ink-muted">
          طرح اصلی گواهی‌نامه خود را یک‌بار بارگذاری کنید، سپس جای نام شرکت‌کننده را تنظیم نمایید. هر ذخیره یک نسخه
          تازه می‌سازد تا گواهی‌نامه‌های پیشین قابل بازسازی بمانند.
        </p>
      </div>

      <TemplateUpload />

      {templates.length === 0 ? (
        <EmptyState
          title="هنوز قالبی نیست"
          body="طرح گواهی‌نامه را از بخش بالا بارگذاری کنید تا نخستین قالب ساخته شود."
        />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {templates.map((template) => (
              <Link
                key={template.id}
                href={`/admin/templates?templateId=${template.id}`}
                className={`group rounded-xl border bg-surface p-3 transition-colors hover:border-brand/50 ${
                  selected?.id === template.id ? "border-brand/60 ring-1 ring-brand/20" : "border-line"
                }`}
              >
                <div className="overflow-hidden rounded-lg border border-line bg-tint">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/admin/templates/${template.id}/file`}
                    alt={template.name}
                    loading="lazy"
                    decoding="async"
                    className="h-32 w-full object-cover"
                  />
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <p className="truncate text-[13px] font-medium text-ink">{template.name}</p>
                  <div className="flex shrink-0 gap-1">
                    <Badge tone={template.status === "ready" ? "success" : "warning"}>
                      {template.status === "ready" ? "آماده" : "ناتمام"}
                    </Badge>
                    {template.isDefault && <Badge tone="brand">پیش‌فرض</Badge>}
                  </div>
                </div>
                <p className="mt-1 text-[11px] text-ink-faint">
                  نسخه {faNum(template.versions[0]?.version ?? 1)} · {faNum(template.width)}×{faNum(template.height)} پیکسل ·{" "}
                  {faDateTime(template.updatedAt)}
                </p>
              </Link>
            ))}
          </div>

          {selected && (
            <Card>
              <CardHeader
                title="جای نام شرکت‌کننده"
                description="روی کادر بزنید تا انتخاب شود، سپس جای آن، اندازه و فونت را تنظیم کنید."
              />
              <div className="p-4">
                <TemplateEditor
                  key={selected.id + (selected.versions[0]?.version ?? 1)}
                  templateId={selected.id}
                  name={selected.name}
                  status={selected.status}
                  isDefault={selected.isDefault}
                  width={selected.width}
                  height={selected.height}
                  fields={parseFields(selected.versions[0]?.fieldsJson ?? selected.fieldsJson)}
                />
              </div>
            </Card>
          )}
        </>
      )}
    </div>
  );
}
