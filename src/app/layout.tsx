import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "FREVO — Webinars that move your work forward",
    template: "%s · FREVO",
  },
  description:
    "FREVO runs webinars for independent professionals and issues verifiable certificates automatically. Work Free. Grow Beyond.",
  metadataBase: new URL(process.env.APP_ORIGIN || "http://localhost:3000"),
  openGraph: {
    title: "FREVO — Webinars that move your work forward",
    description: "Live sessions and verifiable certificates for people building work they own.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-page text-ink antialiased">{children}</body>
    </html>
  );
}
