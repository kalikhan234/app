import { Badge, Stat } from "@/components/ui/kit";
import { RegistrationTable, type RegistrationRow } from "@/components/admin/registration-table";
import { db } from "@/lib/db";
import { formatInZone } from "@/lib/dates";
import { faNum } from "@/lib/fa";

export const dynamic = "force-dynamic";

export const metadata = { title: "شرکت‌کنندگان" };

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
    take: 2000,
  });

  const people = new Map<string, Person>();
  for (const registration of registrations) {
    const existing = people.get(registration.emailNormalized);
    const row: RegistrationRow = {
      id: registration.id,
      code: registration.code,
      firstName: registration.firstName,
      lastName: registration.lastName,
      email: registration.email,
      status: registration.status,
      approvalStatus: registration.approvalStatus,
      attendanceStatus: registration.attendanceStatus,
      minutesAttended: registration.minutesAttended,
      createdAt: formatInZone(registration.createdAt, registration.webinar.timezone),
      webinarId: registration.webinarId,
      webinarTitle: registration.webinar.title,
      certificateId: registration.certificate?.certificateId ?? null,
    };

    if (existing) {
      existing.webinars.add(registration.webinarId);
      if (registration.attendanceStatus === "attended") existing.attended += 1;
      if (registration.certificate) existing.certificates += 1;
      existing.rows.push(row);
      if (registration.createdAt > existing.lastSeen) existing.lastSeen = registration.createdAt;
    } else {
      people.set(registration.emailNormalized, {
        emailNormalized: registration.emailNormalized,
        name: `${registration.firstName} ${registration.lastName}`,
        email: registration.email,
        webinars: new Set([registration.webinarId]),
        attended: registration.attendanceStatus === "attended" ? 1 : 0,
        certificates: registration.certificate ? 1 : 0,
        lastSeen: registration.createdAt,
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
      <h1 className="text-[22px] font-bold text-ink">شرکت‌کنندگان</h1>
      <p className="mt-1 text-[13px] text-ink-muted">
        برای هر شخص یک رکورد، با همه وبینارهایی که در آن شرکت کرده است.
      </p>

      <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="افراد" value={faNum(list.length)} hint="ایمیل‌های یکتا" />
        <Stat label="شرکت‌کنندگان تکراری" value={faNum(repeat)} hint="در بیش از یک وبینار" />
        <Stat label="دارای گواهی‌نامه" value={faNum(withCertificates)} hint="دست‌کم یک گواهی" />
        <Stat label="ثبت‌نام‌ها" value={faNum(allRows.length)} hint="در همه وبینارها" />
      </div>

      <div className="mt-6 overflow-x-auto rounded-xl border border-line bg-surface">
        <table className="w-full min-w-[680px] text-right text-[13px]">
          <thead className="border-b border-line bg-tint text-[11.5px] text-ink-faint">
            <tr>
              <th className="px-4 py-2.5 font-medium">شرکت‌کننده</th>
              <th className="px-4 py-2.5 font-medium">وبینارها</th>
              <th className="px-4 py-2.5 font-medium">حضور</th>
              <th className="px-4 py-2.5 font-medium">گواهی‌نامه</th>
              <th className="px-4 py-2.5 font-medium">آخرین فعالیت</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {list.slice(0, 200).map((person) => (
              <tr key={person.emailNormalized} className="hover:bg-tint/50">
                <td className="px-4 py-2.5">
                  <p className="font-medium text-ink">{person.name}</p>
                  <p className="mt-0.5 text-[11px] text-ink-faint" dir="ltr">
                    {person.email}
                  </p>
                </td>
                <td className="fa-num px-4 py-2.5 text-ink-soft">{faNum(person.webinars.size)}</td>
                <td className="fa-num px-4 py-2.5 text-ink-soft">{faNum(person.attended)}</td>
                <td className="px-4 py-2.5">
                  {person.certificates > 0 ? (
                    <Badge tone="success">{faNum(person.certificates)}</Badge>
                  ) : (
                    <span className="text-[12px] text-ink-faint">—</span>
                  )}
                </td>
                <td className="fa-num px-4 py-2.5 text-[11px] text-ink-faint">
                  {formatInZone(person.lastSeen, "Asia/Kabul")}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2 className="mt-9 text-[16px] font-semibold text-ink">ثبت‌نام‌های جداگانه</h2>
      <p className="mt-1 text-[12px] text-ink-muted">حضور را تغییر دهید یا یک ثبت‌نام را لغو کنید.</p>
      <div className="mt-4">
        <RegistrationTable rows={allRows} mode="participants" />
      </div>
    </div>
  );
}
