import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "فریوو — وبینارها و گواهی‌نامه‌های معتبر",
    template: "%s · فریوو",
  },
  description:
    "فریوو برای کارشناسان مستقل وبینار برگزار می‌کند و پس از شرکت، گواهی‌نامه قابل تأیید صادر می‌کند. آزاد کار کن. فراتر رشد کن.",
  metadataBase: new URL(process.env.APP_ORIGIN || "http://localhost:3000"),
  openGraph: {
    title: "فریوو — وبینارها و گواهی‌نامه‌های معتبر",
    description: "جلسه‌های زنده و گواهی‌نامه‌های قابل تأیید برای کسانی که کار خودشان را می‌سازند.",
    type: "website",
    locale: "fa_AF",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#253819",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="fa" dir="rtl">
      <head>
        <link rel="preload" href="/fonts/Vazirmatn-Regular.ttf" as="font" type="font/ttf" crossOrigin="anonymous" />
      </head>
      <body className="min-h-screen bg-page text-ink antialiased">{children}</body>
    </html>
  );
}
