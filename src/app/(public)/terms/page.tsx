export const metadata = { title: "شرایط استفاده" };

const SECTIONS = [
  {
    title: "ثبت‌نام در وبینارها",
    body: [
      "ثبت‌نام با وارد کردن نام، تخلص و ایمیل انجام می‌شود و باید اطلاعات درست باشد؛ نام وارد‌شده روی گواهی‌نامه چاپ می‌شود.",
      "هر ثبت‌نام یک کد یکتا دارد که برای پیگیری و تأیید گواهی‌نامه به کار می‌رود.",
    ],
  },
  {
    title: "گواهی‌نامه‌ها",
    body: [
      "گواهی‌نامه پس از شرکت در جلسه و تأیید حضور توسط برگزارکننده صادر می‌شود.",
      "فریوو می‌تواند گواهی‌نامه‌ای را در صورت اشتباه بودن اطلاعات یا نقض این شرایط باطل کند. وضعیت هر گواهی‌نامه در صفحه تأیید قابل بررسی است.",
    ],
  },
  {
    title: "استفاده منصفانه",
    body: [
      "محتوای وبینارها برای استفاده شخصی و آموزشی است. بازفروش یا انتشار تجاری محتوا بدون اجازه کتبی فریوو مجاز نیست.",
      "تلاش برای ثبت‌نام خودکار، جعل گواهی‌نامه یا سوءاستفاده از سامانه باعث مسدود شدن دسترسی می‌شود.",
    ],
  },
  {
    title: "تغییرات",
    body: [
      "فریوو می‌تواند زمان وبینارها را تغییر دهد یا جلسه‌ای را لغو کند. در چنین حالتی ثبت‌نام‌کنندگان از طریق ایمیل آگاه می‌شوند.",
    ],
  },
];

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-12">
      <h1 className="text-[26px] font-bold text-ink">شرایط استفاده</h1>
      <p className="mt-2 text-[13px] leading-[1.9] text-ink-muted">
        با ثبت‌نام در وبینارها یا استفاده از سامانه گواهی‌نامه، این شرایط را می‌پذیرید.
      </p>

      <div className="mt-8 space-y-7">
        {SECTIONS.map((section) => (
          <section key={section.title}>
            <h2 className="text-[15px] font-semibold text-ink">{section.title}</h2>
            <div className="mt-2 space-y-2">
              {section.body.map((paragraph, index) => (
                <p key={index} className="text-[13px] leading-[1.95] text-ink-soft">
                  {paragraph}
                </p>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
