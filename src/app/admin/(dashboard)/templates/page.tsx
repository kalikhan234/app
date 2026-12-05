import Link from "next/link";
import { Badge, Card, CardHeader, EmptyState } from "@/components/ui/kit";
import { TemplateEditor } from "@/components/admin/template-editor";
import { TemplateUpload } from "@/components/admin/template-upload";
import { db } from "@/lib/db";
import { parseFields } from "@/lib/certificates/fields";
import { timeAgo } from "@/lib/dates";

export const dynamic = "force-dynamic";

export default async function TemplatesPage({ searchParams }: { searchParams: Promise<{ templateId?: string }> }) {
  const { templateId } = await searchParams;
  const templates = await db.certificateTemplate.findMany({
    orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
    include: { versions: { orderBy: { version: "desc" }, take: 1 } },
  });

  const selected = templates.find((template) => template.id === templateId) ?? templates[0];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink">Certificate templates</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Upload brand artwork once, then position the dynamic fields. Each save publishes a new version so previously
          issued certificates stay reproducible.
        </p>
      </div>

      <TemplateUpload />

      {templates.length === 0 ? (
        <EmptyState title="No templates yet" body="Upload certificate artwork above to create the first template." />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {templates.map((template) => (
              <Link
                key={template.id}
                href={`/admin/templates?templateId=${template.id}`}
                className={`group rounded-xl border bg-white p-3 transition hover:border-brand/50 ${
                  selected?.id === template.id ? "border-brand/60 ring-1 ring-brand/20" : "border-line"
                }`}
              >
                <div className="overflow-hidden rounded-lg border border-line bg-tint">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/api/admin/templates/${template.id}/file`}
                    alt={template.name}
                    className="h-32 w-full object-cover"
                  />
                </div>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-medium text-ink">{template.name}</p>
                  <div className="flex shrink-0 gap-1">
                    <Badge tone={template.status === "ready" ? "ok" : "warn"}>{template.status}</Badge>
                    {template.isDefault && <Badge tone="brand">default</Badge>}
                  </div>
                </div>
                <p className="mt-1 text-[11px] text-ink-faint">
                  v{template.versions[0]?.version ?? 1} · {template.width}×{template.height}px ·{" "}
                  {timeAgo(template.updatedAt)}
                </p>
              </Link>
            ))}
          </div>

          {selected && (
            <Card>
              <CardHeader
                title="Field layout"
                subtitle="Click a box to select it, then adjust its position, size and typography."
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
