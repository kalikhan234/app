import { db } from "@/lib/db";

export const PUBLIC_WEBINAR_STATUSES = ["published", "completed"] as const;

export function webinarIsUpcoming(startsAt: Date): boolean {
  return startsAt.getTime() > Date.now();
}

export async function getPublicWebinars() {
  return db.webinar.findMany({
    where: { status: { in: ["published", "completed"] } },
    orderBy: { startsAt: "asc" },
  });
}

export async function getUpcomingWebinars(limit?: number) {
  return db.webinar.findMany({
    where: { status: "published", startsAt: { gt: new Date() } },
    orderBy: { startsAt: "asc" },
    take: limit,
  });
}

export async function getPublicStats() {
  const [sessions, registrations, certificates] = await Promise.all([
    db.webinar.count({ where: { status: "completed" } }),
    db.registration.count({ where: { status: "confirmed" } }),
    db.certificate.count({ where: { status: "active" } }),
  ]);
  return { sessions, registrations, certificates };
}

export async function getWebinarBySlug(slug: string) {
  return db.webinar.findUnique({ where: { slug } });
}

export async function getRegistrationCount(webinarId: string) {
  return db.registration.count({ where: { webinarId, status: "confirmed" } });
}

/** Registration state for the public detail page (no personal data). */
export async function getWebinarPublicState(webinarId: string) {
  const [registered, certificates] = await Promise.all([
    db.registration.count({ where: { webinarId, status: "confirmed" } }),
    db.certificate.count({ where: { webinarId, status: "active" } }),
  ]);
  return { registered, certificates };
}

export function isRegistrationOpen(webinar: {
  status: string;
  startsAt: Date;
  registrationDeadline: Date | null;
}): boolean {
  if (webinar.status !== "published") return false;
  if (webinar.startsAt.getTime() <= Date.now()) return false;
  if (webinar.registrationDeadline && webinar.registrationDeadline.getTime() <= Date.now()) return false;
  return true;
}
