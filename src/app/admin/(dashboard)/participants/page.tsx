import { Card, Stat, Badge } from "@/components/ui/kit";
import { RegistrationTable, type RegistrationRow } from "@/components/admin/registration-table";
import { db } from "@/lib/db";
import { formatInZone } from "@/lib/dates";

export const dynamic = "force-dynamic";

type Person = {
  emailNormalized: string;
  name: string;
  email: string;
  webinars: Set<string>;
  attended: number;
  certificates: number;
  lastSeen: Date;
  rows: RegistrationRow[];
};

export default async function ParticipantsPage() {
  const registrations = await db.registration.findMany({
    include: {
      webinar: { select: { title: true, timezone: true } },
      certificate: { select: { certificateId: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  const people = new Map<string, Person>();
  for (const reg of registrations) {
    const existing = people.get(reg.emailNormalized);
    const row: RegistrationRow = {
      id: reg.id,
      code: reg.code,
      firstName: reg.firstName,
      lastName: reg.lastName,
      email: reg.email,
      status: reg.status,
      approvalStatus: reg.approvalStatus,
      attendanceStatus: reg.attendanceStatus,
      minutesAttended: reg.minutesAttended,
      createdAt: formatInZone(reg.createdAt, reg.webinar.timezone),
      webinarId: reg.webinarId,
      webinarTitle: reg.webinar.title,
      certificateId: reg.certificate?.certificateId ?? null,
    };
    if (existing) {
      existing.webinars.add(reg.webinarId);
      if (reg.attendanceStatus === "attended") existing.attended++;
      if (reg.certificate) existing.certificates++;
      existing.rows.push(row);
      if (reg.createdAt > existing.lastSeen) existing.lastSeen = reg.createdAt;
    } else {
      people.set(reg.emailNormalized, {
        emailNormalized: reg.emailNormalized,
        name: `${reg.firstName} ${reg.lastName}`,
        email: reg.email,
        webinars: new Set([reg.webinarId]),
        attended: reg.attendanceStatus === "attended" ? 1 : 0,
        certificates: reg.certificate ? 1 : 0,
        lastSeen: reg.createdAt,
        rows: [row],
      });
    }
  }

  const list = [...people.values()].sort((a, b) => b.lastSeen.getTime() - a.lastSeen.getTime());
  const repeat = list.filter((person) => person.webinars.size > 1).length;
  const withCertificates = list.filter((person) => person.certificates > 0).length;

  const allRows = list.flatMap((person) => person.rows);

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink">Participants</h1>
      <p className="mt-1 text-sm text-ink-muted">One record per person, grouped across every webinar they joined.</p>

      <div className="mt-5 grid gap-3 sm:grid-cols-4">
        <Stat label="People" value={String(list.length)} hint="Unique email addresses" />
        <Stat label="Repeat attendees" value={String(repeat)} hint="Joined more than one webinar" />
        <Stat label="With certificates" value={String(withCertificates)} hint="At least one issued" />
        <Stat label="Registrations" value={String(allRows.length)} hint="Across all webinars" />
      </div>

      <div className="mt-6 overflow-x-auto rounded-xl border border-line bg-white">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="border-b border-line bg-tint text-[11px] uppercase tracking-[0.08em] text-ink-faint">
            <tr>
              <th className="px-4 py-2.5 font-medium">Participant</th>
              <th className="px-4 py-2.5 font-medium">Webinars</th>
              <th className="px-4 py-2.5 font-medium">Attended</th>
              <th className="px-4 py-2.5 font-medium">Certificates</th>
              <th className="px-4 py-2.5 font-medium">Last activity</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {list.slice(0, 200).map((person) => (
              <tr key={person.emailNormalized} className="hover:bg-tint/50">
                <td className="px-4 py-2.5">
                  <p className="font-medium text-ink">{person.name}</p>
                  <p className="text-[11px] text-ink-faint">{person.email}</p>
                </td>
                <td className="px-4 py-2.5 text-ink-soft">{person.webinars.size}</td>
                <td className="px-4 py-2.5 text-ink-soft">{person.attended}</td>
                <td className="px-4 py-2.5">
                  {person.certificates > 0 ? <Badge tone="ok">{person.certificates}</Badge> : <span className="text-xs text-ink-faint">—</span>}
                </td>
                <td className="px-4 py-2.5 text-[11px] text-ink-faint">{formatInZone(person.lastSeen, "UTC")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mt-10 text-lg font-semibold text-ink">Individual registrations</h2>
      <p className="mt-1 text-xs text-ink-muted">Update attendance or cancel a single registration below.</p>
      <div className="mt-4">
        <RegistrationTable rows={allRows} mode="participants" />
      </div>
    </div>
  );
}
