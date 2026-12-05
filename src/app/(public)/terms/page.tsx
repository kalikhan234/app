export const metadata = { title: "Terms of use" };

const sections = [
  {
    heading: "The service",
    body: [
      "FREVO provides free live webinars and, where you meet the attendance requirement, a certificate of completion. By registering for a webinar you agree to these terms.",
    ],
  },
  {
    heading: "Registration",
    body: [
      "You must provide accurate details and use an email address you control. One registration per person per webinar; duplicate attempts re-send the existing confirmation rather than creating a second place.",
      "Places are personal and may not be transferred or resold. We may decline or cancel a registration where we reasonably believe the details are false or the service is being abused.",
    ],
  },
  {
    heading: "Attending",
    body: [
      "Joining links are for registered participants and should not be shared publicly. Sessions may be recorded for internal quality purposes; we will tell you before a session if a recording will be published.",
      "Schedules can change. If we move or cancel a session we will email registered participants using the address on file.",
    ],
  },
  {
    heading: "Certificates",
    body: [
      "A certificate is issued when you are marked as attended, your registration is approved, and you meet the minimum attendance time for that session. Meeting these conditions does not guarantee a specific grade, credit or professional accreditation; certificates record participation and completion of the session.",
      "Each certificate carries a unique ID and a public verification page. We may revoke a certificate where attendance was recorded in error, the registration was fraudulent, or the certificate was altered. A revoked certificate shows as revoked on the verification page.",
    ],
  },
  {
    heading: "Acceptable use",
    body: [
      "Do not attempt to disrupt sessions, scrape participant data, probe or overload the service, or use it to send unsolicited messages. Automated registration or verification attempts are rate limited.",
    ],
  },
  {
    heading: "Content and intellectual property",
    body: [
      "Session materials remain the property of FREVO and the speaker. You may use your certificate to evidence your participation. You may not modify a certificate, or present one as issued for a different person, session or date.",
    ],
  },
  {
    heading: "Availability and liability",
    body: [
      "We work to keep the service available but cannot promise uninterrupted access; live sessions depend on third-party networks and conferencing tools. To the extent permitted by law, our liability for any claim relating to a free webinar is limited to the amount you paid to attend it.",
    ],
  },
  {
    heading: "Changes and governing law",
    body: [
      "We may update these terms; material changes will be announced on this page before they apply to a new registration. These terms are governed by the laws of England and Wales, without affecting consumer rights you have where you live.",
    ],
  },
  {
    heading: "Contact",
    body: ["Questions about these terms: hello@frevo.org."],
  },
];

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-6 py-14">
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Legal</p>
      <h1 className="mt-3 text-3xl font-semibold tracking-[-0.02em] text-ink">Terms of use</h1>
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
