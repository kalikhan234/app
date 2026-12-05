import Link from "next/link";
import { WebinarForm } from "@/components/admin/webinar-form";
import { db } from "@/lib/db";
import { toZonedInput } from "@/lib/form-dates";

export const dynamic = "force-dynamic";

export const metadata = { title: "وبینار جدید" };

export default async function NewWebinarPage() {
  const templates = await db.certificateTemplate.findMany({
    orderBy: [{ isDefault: "desc" }, { name: "asc" }],
  });
  const nextWeek = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  nextWeek.setUTCMinutes(0, 0, 0);
  nextWeek.setUTCHours(15);

  return (
    <div className="mx-auto max-w-3xl">
      <nav className="text-[12px] text-ink-muted">
        <Link href="/admin/webinars" className="hover:text-brand">
          وبینارها
        </Link>
        <span className="mx-1.5">/</span>
        <span className="text-ink">جدید</span>
      </nav>
      <h1 className="mt-2 text-[22px] font-bold text-ink">ساختن وبینار</h1>
      <p className="mt-1 text-[13px] leading-[1.9] text-ink-muted">
        هر وقت آماده بودید منتشر کنید. ثبت‌نام، یادآوری‌ها و ارسال گواهی‌نامه خودکار زمان‌بندی می‌شود.
      </p>

      <div className="mt-6">
        <WebinarForm
          templates={templates.map((template) => ({
            id: template.id,
            name: template.name,
            isDefault: template.isDefault,
          }))}
          initial={{
            title: "",
            slug: "",
            description: "",
            speakerName: "",
            speakerTitle: "",
            startsAtLocal: toZonedInput(nextWeek, "Asia/Kabul"),
            durationMinutes: 60,
            timezone: "Asia/Kabul",
            meetingUrl: "",
            registrationDeadlineLocal: "",
            status: "draft",
            templateId: templates.find((template) => template.isDefault)?.id ?? "",
            dayOfSendHour: 9,
            startNoticeMinutes: 10,
            minAttendanceMinutes: 30,
          }}
        />
      </div>
    </div>
  );
}
