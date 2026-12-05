import Link from "next/link";
import { WebinarForm } from "@/components/admin/webinar-form";
import { db } from "@/lib/db";
import { toZonedInput } from "@/lib/form-dates";

export const dynamic = "force-dynamic";

export default async function NewWebinarPage() {
  const templates = await db.certificateTemplate.findMany({ orderBy: [{ isDefault: "desc" }, { name: "asc" }] });
  const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  nextWeek.setUTCMinutes(0, 0, 0);
  nextWeek.setUTCHours(15);

  return (
    <div className="mx-auto max-w-3xl">
      <nav className="text-xs text-ink-muted">
        <Link href="/admin/webinars" className="hover:text-brand">
          Webinars
        </Link>
        <span className="mx-1.5">/</span>
        <span className="text-ink">New</span>
      </nav>
      <h1 className="mt-2 text-2xl font-semibold tracking-[-0.02em] text-ink">Create a webinar</h1>
      <p className="mt-1 text-sm text-ink-muted">
        Publish when you are ready. Registration, reminders and certificate delivery are scheduled automatically.
      </p>

      <div className="mt-6">
        <WebinarForm
          templates={templates.map((t) => ({ id: t.id, name: t.name, isDefault: t.isDefault }))}
          initial={{
            title: "",
            slug: "",
            description: "",
            speakerName: "",
            speakerTitle: "",
            startsAtLocal: toZonedInput(nextWeek, "UTC"),
            durationMinutes: 60,
            timezone: "UTC",
            meetingUrl: "",
            registrationDeadlineLocal: "",
            status: "draft",
            templateId: templates.find((t) => t.isDefault)?.id ?? "",
            dayOfSendHour: 9,
            startNoticeMinutes: 10,
            minAttendanceMinutes: 30,
          }}
        />
      </div>
    </div>
  );
}
