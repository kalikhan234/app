import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Arval - Personal AI Assistant",
  description: "Your personal AI assistant. Experience the future of conversational AI with Arval.",
  keywords: ["Arval", "AI Assistant", "Personal Assistant", "Chat AI", "Next.js", "TypeScript"],
  authors: [{ name: "Arval Team" }],
  openGraph: {
    title: "Arval - Personal AI Assistant",
    description: "Your personal AI assistant. Experience the future of conversational AI.",
    url: "https://arval.ai",
    siteName: "Arval",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Arval - Personal AI Assistant",
    description: "Your personal AI assistant. Experience the future of conversational AI.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
