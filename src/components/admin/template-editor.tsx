"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Card, Field, inputClass, selectClass } from "@/components/ui/kit";
import type { CertificateField } from "@/lib/certificates/fields";

export function TemplateEditor({
  templateId,
  name,
  status,
  isDefault,
  width,
  height,
  fields,
}: {
  templateId: string;
  name: string;
  status: string;
  isDefault: boolean;
  width: number;
  height: number;
  fields: CertificateField[];
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<CertificateField[]>(fields);
  const [templateName, setTemplateName] = useState(name);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [activeKey, setActiveKey] = useState(fields[0]?.key ?? "");
  const [showGuides, setShowGuides] = useState(true);

  const scale = Math.min(900 / width, 1);

  function patchField(key: string, patch: Partial<CertificateField>) {
    setDraft((prev) => prev.map((field) => (field.key === key ? { ...field, ...patch } : field)));
  }

  async function save(next?: { status?: string; isDefault?: boolean }) {
    setBusy(true);
    setNotice("");
    try {
      const response = await fetch(`/api/admin/templates/${templateId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: templateName, fields: draft, ...next }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? "Could not save template");
      setNotice(`Saved as version ${payload.data.version}.`);
      router.refresh();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Could not save template");
    } finally {
      setBusy(false);
    }
  }

  const active = draft.find((field) => field.key === activeKey) ?? draft[0];

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold text-ink">{name}</p>
            <Badge tone={status === "ready" ? "ok" : "warn"}>{status}</Badge>
            {isDefault && <Badge tone="brand">default</Badge>}
          </div>
          <label className="flex items-center gap-1.5 text-[11px] text-ink-muted">
            <input type="checkbox" checked={showGuides} onChange={(event) => setShowGuides(event.target.checked)} />
            Show field guides
          </label>
        </div>

        <div className="mt-3 overflow-hidden rounded-lg border border-line bg-tint">
          <div className="relative mx-auto" style={{ width: width * scale, height: height * scale }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/admin/templates/${templateId}/file`}
              alt="Certificate artwork preview"
              className="absolute inset-0 h-full w-full object-contain"
            />
            {draft.map((field) => {
              const isActive = field.key === active?.key;
              return (
                <button
                  key={field.key}
                  type="button"
                  onClick={() => setActiveKey(field.key)}
                  className={`absolute rounded-[2px] text-left ${
                    showGuides || isActive ? "border" : "border-0"
                  } ${isActive ? "border-brand bg-brand/10" : "border-dashed border-ink-faint/40"}`}
                  style={{
                    left: field.x * scale,
                    top: field.y * scale,
                    width: field.width * scale,
                    height: field.height * scale,
                    opacity: field.visible ? 1 : 0.35,
                  }}
                  title={field.label}
                >
                  <span className="pointer-events-none block truncate px-1 text-[9px] leading-tight text-ink-faint">
                    {field.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button size="sm" variant="primary" onClick={() => save({ status: "ready" })} disabled={busy}>
            {busy ? "Saving…" : "Save layout"}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => save({ isDefault: true })} disabled={busy || isDefault}>
            Use as default
          </Button>
          {notice && <p className="text-xs text-ink-soft">{notice}</p>}
        </div>
        <p className="mt-2 text-[11px] text-ink-faint">
          Canvas {width}×{height}px. Saving publishes a new template version; certificates already issued keep their
          original version.
        </p>
      </Card>

      <div className="space-y-4">
        <Card className="p-4">
          <Field label="Template name">
            <input value={templateName} onChange={(event) => setTemplateName(event.target.value)} className={`${inputClass} h-9`} />
          </Field>
          <Field label="Field" className="mt-3">
            <select value={active?.key ?? ""} onChange={(event) => setActiveKey(event.target.value)} className={`${selectClass} h-9`}>
              {draft.map((field) => (
                <option key={field.key} value={field.key}>
                  {field.label}
                </option>
              ))}
            </select>
          </Field>
        </Card>

        {active && (
          <Card className="p-4">
            <div className="grid grid-cols-2 gap-2">
              {(["x", "y", "width", "height"] as const).map((key) => (
                <label key={key} className="text-[11px] text-ink-muted">
                  {key}
                  <input
                    type="number"
                    value={active[key]}
                    onChange={(event) => patchField(active.key, { [key]: Number(event.target.value) } as Partial<CertificateField>)}
                    className={`${inputClass} mt-1 h-8 text-xs`}
                  />
                </label>
              ))}
              <label className="text-[11px] text-ink-muted">
                font size
                <input
                  type="number"
                  min={6}
                  max={120}
                  value={active.fontSize}
                  onChange={(event) => patchField(active.key, { fontSize: Number(event.target.value) })}
                  className={`${inputClass} mt-1 h-8 text-xs`}
                />
              </label>
              <label className="text-[11px] text-ink-muted">
                weight
                <select
                  value={active.fontWeight}
                  onChange={(event) => patchField(active.key, { fontWeight: Number(event.target.value) as 400 | 500 | 600 | 700 })}
                  className={`${selectClass} mt-1 h-8 text-xs`}
                >
                  {[400, 500, 600, 700].map((weight) => (
                    <option key={weight} value={weight}>
                      {weight}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-[11px] text-ink-muted">
                align
                <select
                  value={active.align}
                  onChange={(event) => patchField(active.key, { align: event.target.value as CertificateField["align"] })}
                  className={`${selectClass} mt-1 h-8 text-xs`}
                >
                  <option value="left">left</option>
                  <option value="center">center</option>
                  <option value="right">right</option>
                </select>
              </label>
              <label className="text-[11px] text-ink-muted">
                colour
                <input
                  type="color"
                  value={active.color}
                  onChange={(event) => patchField(active.key, { color: event.target.value })}
                  className="mt-1 h-8 w-full rounded border border-line"
                />
              </label>
            </div>

            {active.staticText !== undefined && (
              <label className="mt-3 block text-[11px] text-ink-muted">
                static text
                <input
                  value={active.staticText ?? ""}
                  onChange={(event) => patchField(active.key, { staticText: event.target.value })}
                  className={`${inputClass} mt-1 h-8 text-xs`}
                />
              </label>
            )}

            <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-ink-muted">
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={active.visible} onChange={(event) => patchField(active.key, { visible: event.target.checked })} />
                visible
              </label>
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={active.uppercase} onChange={(event) => patchField(active.key, { uppercase: event.target.checked })} />
                uppercase
              </label>
              <label className="flex items-center gap-1.5">
                <input type="checkbox" checked={active.autoShrink} onChange={(event) => patchField(active.key, { autoShrink: event.target.checked })} />
                auto-shrink
              </label>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
