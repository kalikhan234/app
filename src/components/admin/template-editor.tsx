"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Badge, Button, Card, Field, inputClass, selectClass, statusTone } from "@/components/ui/kit";
import type { CertificateField } from "@/lib/certificates/fields";
import { ERROR_FA, faNum } from "@/lib/fa";

const FIELD_LABELS: Record<string, string> = {
  participant_name: "نام و تخلص شرکت‌کننده",
  first_name: "نام",
  last_name: "تخلص",
  webinar_title: "عنوان وبینار",
  issue_date: "تاریخ صدور",
  certificate_id: "کد گواهی‌نامه",
};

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
  const [failed, setFailed] = useState(false);
  const [activeKey, setActiveKey] = useState(fields[0]?.key ?? "");
  const [showGuides, setShowGuides] = useState(true);

  const scale = Math.min(900 / width, 1);

  function patchField(key: string, patch: Partial<CertificateField>) {
    setDraft((prev) => prev.map((field) => (field.key === key ? { ...field, ...patch } : field)));
  }

  async function save(next?: { status?: string; isDefault?: boolean }) {
    setBusy(true);
    setNotice("");
    setFailed(false);
    try {
      const response = await fetch(`/api/admin/templates/${templateId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: templateName, fields: draft, ...next }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload?.error?.message ?? ERROR_FA.generic);
      setNotice(`به‌صورت نسخه ${faNum(payload.data.version)} ذخیره شد.`);
      router.refresh();
    } catch {
      setFailed(true);
      setNotice(ERROR_FA.network);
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
            <p className="text-[13.5px] font-semibold text-ink">{name}</p>
            <Badge tone={statusTone(status)}>{status === "ready" ? "آماده" : "پیش‌نویس"}</Badge>
            {isDefault && <Badge tone="brand">پیش‌فرض</Badge>}
          </div>
          <label className="flex items-center gap-1.5 text-[11px] text-ink-muted">
            <input type="checkbox" checked={showGuides} onChange={(event) => setShowGuides(event.target.checked)} />
            نمایش کادر جایگاه‌ها
          </label>
        </div>

        <div className="mt-3 overflow-hidden rounded-lg border border-line bg-tint">
          <div className="relative mx-auto" style={{ width: width * scale, height: height * scale }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/api/admin/templates/${templateId}/file`}
              alt="پیش‌نمایش طرح گواهی‌نامه"
              loading="lazy"
              className="absolute inset-0 h-full w-full object-contain"
            />
            {draft.map((field) => {
              const isActive = field.key === active?.key;
              return (
                <button
                  key={field.key}
                  type="button"
                  onClick={() => setActiveKey(field.key)}
                  className={`absolute rounded-[2px] text-right ${showGuides || isActive ? "border" : "border-0"} ${
                    isActive ? "border-brand bg-brand/10" : "border-dashed border-ink-faint/40"
                  }`}
                  style={{
                    left: field.x * scale,
                    top: field.y * scale,
                    width: field.width * scale,
                    height: field.height * scale,
                    opacity: field.visible ? 1 : 0.35,
                  }}
                  title={FIELD_LABELS[field.key] ?? field.label}
                >
                  <span className="pointer-events-none block truncate px-1 text-[9px] leading-tight text-ink-faint">
                    {FIELD_LABELS[field.key] ?? field.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button size="sm" variant="primary" onClick={() => save({ status: "ready" })} disabled={busy}>
            {busy ? "در حال ذخیره…" : "ذخیره جایگاه‌ها"}
          </Button>
          <Button size="sm" variant="secondary" onClick={() => save({ isDefault: true })} disabled={busy || isDefault}>
            تعیین به‌عنوان پیش‌فرض
          </Button>
          {notice && <p className={`text-[12px] ${failed ? "text-danger" : "text-ink-soft"}`}>{notice}</p>}
        </div>
        <p className="mt-2 text-[11px] leading-[1.8] text-ink-faint">
          اندازه اصلی طرح {faNum(width)}×{faNum(height)} پیکسل است. با ذخیره، نسخه جدیدی از طرح ساخته می‌شود و
          گواهی‌نامه‌های صادرشده با نسخه قبلی خود باقی می‌مانند.
        </p>
      </Card>

      <div className="space-y-4">
        <Card className="p-4">
          <Field label="نام طرح">
            <input
              value={templateName}
              onChange={(event) => setTemplateName(event.target.value)}
              className={`${inputClass} h-9`}
            />
          </Field>
          <Field label="جایگاه متن" className="mt-3">
            <select
              value={active?.key ?? ""}
              onChange={(event) => setActiveKey(event.target.value)}
              className={`${selectClass} h-9`}
            >
              {draft.map((field) => (
                <option key={field.key} value={field.key}>
                  {FIELD_LABELS[field.key] ?? field.label}
                </option>
              ))}
            </select>
          </Field>
        </Card>

        {active && (
          <Card className="p-4">
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  ["x", "فاصله از چپ"],
                  ["y", "فاصله از بالا"],
                  ["width", "عرض کادر"],
                  ["height", "ارتفاع کادر"],
                ] as const
              ).map(([key, text]) => (
                <label key={key} className="text-[11px] text-ink-muted">
                  {text}
                  <input
                    type="number"
                    dir="ltr"
                    value={active[key]}
                    onChange={(event) =>
                      patchField(active.key, { [key]: Number(event.target.value) } as Partial<CertificateField>)
                    }
                    className={`${inputClass} mt-1 h-8 text-[12px]`}
                  />
                </label>
              ))}
              <label className="text-[11px] text-ink-muted">
                اندازه قلم
                <input
                  type="number"
                  min={6}
                  max={120}
                  dir="ltr"
                  value={active.fontSize}
                  onChange={(event) => patchField(active.key, { fontSize: Number(event.target.value) })}
                  className={`${inputClass} mt-1 h-8 text-[12px]`}
                />
              </label>
              <label className="text-[11px] text-ink-muted">
                ضخامت
                <select
                  value={active.fontWeight}
                  onChange={(event) =>
                    patchField(active.key, { fontWeight: Number(event.target.value) as 400 | 500 | 600 | 700 })
                  }
                  className={`${selectClass} mt-1 h-8 text-[12px]`}
                >
                  {[400, 500, 600, 700].map((weight) => (
                    <option key={weight} value={weight}>
                      {weight === 400 ? "معمولی" : weight === 500 ? "نیمه‌ضخیم" : weight === 600 ? "ضخیم" : "بسیار ضخیم"}
                    </option>
                  ))}
                </select>
              </label>
              <label className="text-[11px] text-ink-muted">
                تراز متن
                <select
                  value={active.align}
                  onChange={(event) =>
                    patchField(active.key, { align: event.target.value as CertificateField["align"] })
                  }
                  className={`${selectClass} mt-1 h-8 text-[12px]`}
                >
                  <option value="left">چپ</option>
                  <option value="center">وسط</option>
                  <option value="right">راست</option>
                </select>
              </label>
              <label className="text-[11px] text-ink-muted">
                رنگ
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
                متن ثابت
                <input
                  value={active.staticText ?? ""}
                  onChange={(event) => patchField(active.key, { staticText: event.target.value })}
                  className={`${inputClass} mt-1 h-8 text-[12px]`}
                />
              </label>
            )}

            <div className="mt-3 flex flex-wrap gap-3 text-[11px] text-ink-muted">
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={active.visible}
                  onChange={(event) => patchField(active.key, { visible: event.target.checked })}
                />
                نمایش
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={active.uppercase}
                  onChange={(event) => patchField(active.key, { uppercase: event.target.checked })}
                />
                حروف بزرگ
              </label>
              <label className="flex items-center gap-1.5">
                <input
                  type="checkbox"
                  checked={active.autoShrink}
                  onChange={(event) => patchField(active.key, { autoShrink: event.target.checked })}
                />
                کوچک‌کردن خودکار نام بلند
              </label>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
