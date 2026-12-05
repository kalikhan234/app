export const metadata = { title: "Privacy notice" };

const sections = [
  {
    heading: "Who we are",
    body: [
      "FREVO runs free webinars for independent professionals and issues certificates of completion to participants. This notice explains what personal data we collect, why we collect it, and the choices you have.",
    ],
  },
  {
    heading: "What we collect",
    body: [
      "Registration details: your first name, last name and email address. We store a normalised version of your email address so that duplicate registrations can be detected.",
      "Session data: which webinar you registered for, whether you attended, how many minutes you attended, and who last updated that record.",
      "Certificate data: the certificate ID, issue date, the name printed on the certificate and a SHA-256 fingerprint of the PDF so the document can be verified.",
      "Technical data: a hashed form of your IP address (never the raw address) for rate limiting and abuse prevention, plus a timestamped record of your consent.",
    ],
  },
  {
    heading: "Why we use it",
    body: [
      "To confirm your place, send the session emails you expect (confirmation, reminder, day-of note, start notice), to record attendance, to issue and verify your certificate, and to answer support requests.",
      "Our lawful bases are performance of a contract (delivering the webinar you registered for), legitimate interests (keeping the service secure and preventing abuse), and consent where you ask to receive further communications.",
    ],
  },
  {
    heading: "Emails we send",
    body: [
      "Transactional emails are tied to a webinar you registered for: a confirmation, a reminder 24 hours before, a morning-of note, a start notice shortly before the session, and your certificate when it is issued. You cannot opt out of these while you remain registered, because they carry the joining link and your certificate.",
    ],
  },
  {
    heading: "Sharing",
    body: [
      "We use an email delivery provider to send transactional email. That provider receives the recipient address, the message content and delivery events (sent, delivered, bounced, complained). We do not sell personal data and we do not share it for advertising.",
    ],
  },
  {
    heading: "Retention",
    body: [
      "Registration and attendance records are kept for as long as the certificate needs to remain verifiable. Certificate records are retained for the life of the certificate so that public verification keeps working. Audit logs are kept for up to 24 months. Contact messages are deleted once handled, and at most after 12 months.",
    ],
  },
  {
    heading: "Your rights",
    body: [
      "You can ask for a copy of your data, correction of your details, deletion of your registration, or withdrawal of consent. Deleting a registration also removes the related certificate, which will no longer verify. Contact hello@frevo.org and we will respond within 30 days.",
    ],
  },
  {
    heading: "Cookies",
    body: [
      "The public site sets no advertising or analytics cookies. A single, strictly necessary session cookie is used when an administrator signs in to the management area. It is HTTP-only and expires after eight hours.",
    ],
  },
  {
    heading: "Security",
    body: [
      "Certificates are stored privately and are never publicly listed. Download links are signed and time-limited. Administrative access requires a password-protected account and every sensitive action is written to an audit log. IP addresses used for rate limiting are hashed with a server-side secret.",
    ],
  },
  {
    heading: "Contact",
    body: [
      "Questions about this notice: hello@frevo.org. We may update this notice as the service changes, and the version date below always reflects the current text.",
    ],
  },
];

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-14">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Legal</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-[-0.02em] text-ink">Privacy notice</h1>
      <p className="mt-3 text-sm text-ink-muted">Last updated 26 November 2026</p>

      <div className="mt-10 space-y-9">
        {sections.map((section, index) => (
          <section key={section.heading}>
            <h2 className="text-base font-semibold text-ink">
              {index + 1}. {section.heading}
            </h2>
            <div className="mt-2 space-y-2">
              {section.body.map((paragraph) => (
                <p key={paragraph} className="text-sm leading-relaxed text-ink-soft">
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
