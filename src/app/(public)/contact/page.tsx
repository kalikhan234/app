import { Card, Field, inputClass } from "@/components/ui/kit";
import { ContactForm } from "@/components/site/contact-form";

export const metadata = { title: "Contact" };

export default function ContactPage() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-14">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Contact</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-[-0.02em] text-ink">Talk to the FREVO team</h1>
      <p className="mt-3 max-w-2xl text-sm leading-relaxed text-ink-muted">
        Questions about a session, a certificate, or hosting a FREVO webinar for your own community? Send a note and we
        will reply within two working days.
      </p>

      <div className="mt-10 grid gap-8 lg:grid-cols-[1fr_360px]">
        <Card className="p-6">
          <ContactForm />
        </Card>

        <div className="space-y-4">
          <Card className="p-5">
            <p className="text-sm font-semibold text-ink">Certificate questions</p>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
              Include your certificate ID (starts with FRV-C-) or registration code (FRV-R-) so we can find your record
              quickly.
            </p>
          </Card>
          <Card className="p-5">
            <p className="text-sm font-semibold text-ink">Email</p>
            <p className="mt-1.5 text-sm text-ink-muted">hello@frevo.org</p>
            <p className="mt-4 text-sm font-semibold text-ink">Hours</p>
            <p className="mt-1.5 text-sm text-ink-muted">Monday to Friday, 09:00–17:00 UTC</p>
          </Card>
          <Card className="p-5">
            <p className="text-sm font-semibold text-ink">Data requests</p>
            <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
              Ask us to export or delete your registration data at any time. See the privacy notice for details.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}

export { Field, inputClass };
