"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { LogoMark, cn } from "@/components/ui/kit";
import { ROLE_LABEL } from "@/lib/fa";

const ICONS: Record<string, string> = {
  dashboard: "M3 10.5 12 3l9 7.5M5 9.5V21h14V9.5",
  webinars: "M4 5h16v11H4zM9 20h6M12 16v4",
  registrations: "M7 3h10v18l-5-3-5 3zM9 8h6M9 12h6",
  participants: "M8 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2 21c0-3.3 2.7-6 6-6s6 2.7 6 6M17 8a3 3 0 1 1 0 6M22 21c0-2.8-1.8-5.2-4.3-5.8",
  attendance: "M4 5h16v16H4zM8 3v4M16 3v4M9 14l2.5 2.5L16 11",
  certificates: "M12 3l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.4 6.8 19.1l1-5.8L3.5 9.2l5.9-.9z",
  templates: "M4 4h16v16H4zM4 9h16M9 9v11",
  emails: "M3 6h18v12H3zM3 7l9 6 9-6",
  settings: "M12 15.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1",
  audit: "M6 3h9l5 5v13H6zM14 3v6h6M9 13h6M9 17h4",
  users: "M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 21c0-3.3 2.7-6 6-6s6 2.7 6 6M17 11a3 3 0 1 0 0-6M21 21c0-2.6-1.6-4.8-4-5.6",
};

const NAV = [
  { href: "/admin", label: "داشبورد", icon: "dashboard" },
  { href: "/admin/webinars", label: "وبینارها", icon: "webinars" },
  { href: "/admin/registrations", label: "ثبت‌نام‌ها", icon: "registrations" },
  { href: "/admin/participants", label: "شرکت‌کنندگان", icon: "participants" },
  { href: "/admin/attendance", label: "حضور و غیاب", icon: "attendance" },
  { href: "/admin/certificates", label: "گواهی‌نامه‌ها", icon: "certificates" },
  { href: "/admin/templates", label: "قالب گواهی‌نامه", icon: "templates" },
  { href: "/admin/emails", label: "ایمیل‌ها", icon: "emails" },
  { href: "/admin/settings", label: "تنظیمات", icon: "settings" },
  { href: "/admin/audit", label: "گزارش رویدادها", icon: "audit" },
  { href: "/admin/users", label: "کاربران", icon: "users" },
];

function Icon({ name, className }: { name: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden
    >
      <path d={ICONS[name] ?? ICONS.dashboard} />
    </svg>
  );
}

export function AdminShell({
  user,
  children,
}: {
  user: { name: string; email: string; role: string };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      /* even offline, send the user to the login screen */
    }
    router.replace("/admin/login");
    router.refresh();
  }

  return (
    <div className="min-h-screen bg-canvas lg:grid lg:grid-cols-[240px_1fr]">
      <aside
        className={cn(
          "border-b border-line bg-surface lg:min-h-screen lg:border-b-0 lg:border-l",
          open ? "block" : "hidden lg:block"
        )}
      >
        <div className="flex items-center gap-2.5 px-5 py-5">
          <LogoMark size={30} />
          <div>
            <p className="text-sm font-semibold text-ink">فریوو</p>
            <p className="text-[11px] text-ink-faint">پنل مدیریت</p>
          </div>
        </div>

        <nav className="px-2.5 pb-4" aria-label="ناوبری پنل مدیریت">
          {NAV.map((item) => {
            const active = item.href === "/admin" ? pathname === "/admin" : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                className={cn(
                  "mb-0.5 flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] transition-colors",
                  active ? "bg-brand-soft font-medium text-brand" : "text-ink-soft hover:bg-tint hover:text-ink"
                )}
              >
                <Icon name={item.icon} className={cn("h-4 w-4", active ? "text-brand" : "text-ink-faint")} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-line px-4 py-4">
          <p className="truncate text-[13px] font-medium text-ink">{user.name}</p>
          <p className="truncate text-[11px] text-ink-faint" dir="ltr">{user.email}</p>
          <p className="mt-1 text-[11px] text-ink-muted">{ROLE_LABEL[user.role] ?? user.role}</p>
          <button
            onClick={signOut}
            disabled={signingOut}
            className="mt-2.5 text-[12px] font-medium text-ink-muted underline decoration-line-strong underline-offset-4 hover:text-danger"
          >
            {signingOut ? "در حال خروج…" : "خروج از حساب"}
          </button>
        </div>
      </aside>

      <div className="min-w-0">
        <div className="flex items-center justify-between border-b border-line bg-surface px-4 py-3 lg:hidden">
          <span className="text-sm font-semibold text-ink">پنل مدیریت فریوو</span>
          <button
            onClick={() => setOpen((value) => !value)}
            className="rounded-lg border border-line px-3 py-1.5 text-xs text-ink-soft"
          >
            {open ? "بستن" : "منو"}
          </button>
        </div>
        <main className="px-4 py-6 sm:px-8 sm:py-8">{children}</main>
      </div>
    </div>
  );
}
