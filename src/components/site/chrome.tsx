import Link from "next/link";
import { Wordmark } from "@/components/ui/kit";

const links = [
  { href: "/webinars", label: "وبینارها" },
  { href: "/verify", label: "تأیید گواهی‌نامه" },
  { href: "/contact", label: "تماس با ما" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-page/95">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
        <Link href="/" aria-label="صفحه اصلی فریوو">
          <Wordmark />
        </Link>

        <nav className="hidden items-center gap-7 md:flex" aria-label="ناوبری اصلی">
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-[13.5px] font-medium text-ink-soft transition-colors hover:text-brand"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <Link href="/admin" className="hidden text-[13px] font-medium text-ink-muted hover:text-brand sm:block">
            ورود مدیران
          </Link>
          <Link
            href="/webinars"
            className="inline-flex h-9 items-center rounded-lg bg-brand px-4 text-[13px] font-medium text-white transition-colors hover:bg-brand-hover"
          >
            دیدن جلسه‌ها
          </Link>
        </div>
      </div>

      {/* Mobile navigation stays as plain links: no menu JavaScript, no delay. */}
      <nav className="flex items-center gap-5 overflow-x-auto border-t border-line px-5 py-2 md:hidden" aria-label="ناوبری موبایل">
        {links.map((link) => (
          <Link key={link.href} href={link.href} className="whitespace-nowrap text-[12.5px] font-medium text-ink-soft">
            {link.label}
          </Link>
        ))}
        <Link href="/admin" className="whitespace-nowrap text-[12.5px] font-medium text-ink-faint">
          ورود مدیران
        </Link>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-line bg-surface">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Wordmark size={30} />
          <p className="mt-4 max-w-[230px] text-[13px] leading-relaxed text-ink-muted">
            جلسه‌های زنده و گواهی‌نامه‌های قابل تأیید برای کسانی که کار خودشان را می‌سازند.
          </p>
          <p className="mt-4 text-[12px] font-medium text-ink-faint">آزاد کار کن. فراتر رشد کن.</p>
        </div>

        <div>
          <h3 className="text-[12px] font-semibold text-ink-faint">برنامه</h3>
          <ul className="mt-3 space-y-2 text-[13px] text-ink-soft">
            <li><Link href="/webinars" className="hover:text-brand">وبینارهای پیش‌رو</Link></li>
            <li><Link href="/webinars?filter=past" className="hover:text-brand">جلسه‌های گذشته</Link></li>
            <li><Link href="/verify" className="hover:text-brand">تأیید گواهی‌نامه</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-[12px] font-semibold text-ink-faint">فریوو</h3>
          <ul className="mt-3 space-y-2 text-[13px] text-ink-soft">
            <li><Link href="/contact" className="hover:text-brand">تماس با ما</Link></li>
            <li><Link href="/privacy" className="hover:text-brand">حریم خصوصی</Link></li>
            <li><Link href="/terms" className="hover:text-brand">شرایط استفاده</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="text-[12px] font-semibold text-ink-faint">تیم</h3>
          <ul className="mt-3 space-y-2 text-[13px] text-ink-soft">
            <li><Link href="/admin" className="hover:text-brand">ورود مدیران</Link></li>
            <li><a href="mailto:hello@frevo.org" className="hover:text-brand" dir="ltr">hello@frevo.org</a></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-5 text-[12px] text-ink-faint">
          <span>© ۱۴۰۵ فریوو. تمام حقوق محفوظ است.</span>
          <span>هر گواهی‌نامه شناسه یکتا و اثر انگشت دیجیتال دارد.</span>
        </div>
      </div>
    </footer>
  );
}
