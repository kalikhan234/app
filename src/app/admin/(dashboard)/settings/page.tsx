import { Badge, Card, CardHeader } from "@/components/ui/kit";
import { SettingsForm } from "@/components/admin/settings-form";
import { getSettings } from "@/lib/settings";
import { emailProvider, isLiveEmail } from "@/lib/email/send";

export const dynamic = "force-dynamic";

export const metadata = { title: "تنظیمات" };

export default async function SettingsPage() {
  const settings = await getSettings();
  const live = isLiveEmail();

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-[22px] font-bold text-ink">تنظیمات</h1>
        <p className="mt-1 max-w-2xl text-[13px] leading-[1.9] text-ink-muted">
          نام و نشان سیستم، هویت فرستنده ایمیل، زمان‌بندی یادآوری‌ها و تاریخ به‌روزرسانی صفحات حقوقی.
        </p>
      </div>

      <Card>
        <CardHeader title="وضعیت ارسال ایمیل" description="اینکه اعلان‌ها در این لحظه چگونه فرستاده می‌شوند." />
        <div className="flex flex-wrap items-center gap-3 px-4 pb-4 text-[13px]">
          <Badge tone={live ? "success" : "warning"}>{live ? "ارسال واقعی" : "حالت آزمایشی"}</Badge>
          <p className="text-ink-soft">
            سرویس: <span className="font-medium text-ink">{live ? emailProvider() : "پیش‌نمایش"}</span>
            {!live && " — برای ارسال واقعی، کلید سرویس ایمیل و نشانی فرستنده را در تنظیمات محیطی بگذارید."}
          </p>
        </div>
      </Card>

      <SettingsForm settings={settings} />
    </div>
  );
}
