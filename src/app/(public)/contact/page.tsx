import { Card } from "@/components/ui/kit";
import { ContactForm } from "@/components/site/contact-form";

export const metadata = { title: "تماس با ما" };

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-3xl px-5 py-12">
      <h1 className="text-[26px] font-bold text-ink">تماس با ما</h1>
      <p className="mt-2 max-w-xl text-[13.5px] leading-[1.95] text-ink-soft">
        پرسشی درباره وبینارها، گواهی‌نامه‌ها یا همکاری دارید؟ پیام خود را بنویسید؛ در اولین فرصت پاسخ
        می‌دهیم.
      </p>

      <div className="mt-6 grid gap-5 sm:grid-cols-[1fr_240px]">
        <Card className="p-5">
          <ContactForm />
        </Card>

        <Card className="h-fit p-5">
          <h2 className="text-[13.5px] font-semibold text-ink">راه‌های دیگر</h2>
          <dl className="mt-3 space-y-3 text-[12.5px]">
            <div>
              <dt className="text-ink-muted">ایمیل</dt>
              <dd className="mt-0.5 font-medium text-ink" dir="ltr">
                hello@frevo.org
              </dd>
            </div>
            <div>
              <dt className="text-ink-muted">ساعت پاسخ‌دهی</dt>
              <dd className="mt-0.5 font-medium text-ink">شنبه تا پنجشنبه، ۹ تا ۱۶</dd>
            </div>
            <div>
              <dt className="text-ink-muted">تأیید گواهی‌نامه</dt>
              <dd className="mt-0.5">
                <a href="/verify" className="font-medium text-brand">
                  صفحه تأیید گواهی‌نامه
                </a>
              </dd>
            </div>
          </dl>
        </Card>
      </div>
    </div>
  );
}
