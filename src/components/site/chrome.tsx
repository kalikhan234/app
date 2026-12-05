import Link from "next/link";
import { Wordmark } from "@/components/ui/kit";

const links = [
  { href: "/webinars", label: "Webinars" },
  { href: "/verify", label: "Verify a certificate" },
  { href: "/contact", label: "Contact" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-page/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-5">
        <Link href="/" aria-label="FREVO home">
          <Wordmark />
        </Link>
        <nav className="hidden items-center gap-7 md:flex">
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
          <Link
            href="/admin"
            className="hidden text-[13px] font-medium text-ink-muted hover:text-brand sm:block"
          >
            Admin
          </Link>
          <Link
            href="/webinars"
            className="inline-flex h-9 items-center rounded-lg bg-brand px-4 text-[13px] font-medium text-white transition-colors hover:bg-brand-hover"
          >
            Browse sessions
          </Link>
        </div>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-line bg-white">
      <div className="mx-auto grid max-w-6xl gap-10 px-5 py-12 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <Wordmark size={30} />
          <p className="mt-4 max-w-[220px] text-[13px] leading-relaxed text-ink-muted">
            Live sessions and verifiable certificates for people building work they own.
          </p>
          <p className="mt-4 text-[12px] font-medium uppercase tracking-[0.1em] text-ink-faint">
            Work Free. Grow Beyond.
          </p>
        </div>
        <div>
          <h3 className="text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-faint">Programme</h3>
          <ul className="mt-3 space-y-2 text-[13px] text-ink-soft">
            <li><Link href="/webinars" className="hover:text-brand">Upcoming webinars</Link></li>
            <li><Link href="/webinars?filter=past" className="hover:text-brand">Past sessions</Link></li>
            <li><Link href="/verify" className="hover:text-brand">Verify a certificate</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-faint">Company</h3>
          <ul className="mt-3 space-y-2 text-[13px] text-ink-soft">
            <li><Link href="/contact" className="hover:text-brand">Contact</Link></li>
            <li><Link href="/privacy" className="hover:text-brand">Privacy</Link></li>
            <li><Link href="/terms" className="hover:text-brand">Terms</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-[12px] font-semibold uppercase tracking-[0.1em] text-ink-faint">Team</h3>
          <ul className="mt-3 space-y-2 text-[13px] text-ink-soft">
            <li><Link href="/admin" className="hover:text-brand">Admin sign in</Link></li>
            <li><a href="mailto:hello@frevo.org" className="hover:text-brand">hello@frevo.org</a></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-5 py-5 text-[12px] text-ink-faint">
          <span>© {new Date().getFullYear()} FREVO. All rights reserved.</span>
          <span>Certificates issued with unique IDs and tamper-evident checksums.</span>
        </div>
      </div>
    </footer>
  );
}
