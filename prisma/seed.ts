import { PrismaClient } from "@prisma/client";
import { scryptSync, randomBytes, createHash } from "crypto";
import sharp from "sharp";
import { mkdir, writeFile } from "fs/promises";
import path from "path";
import { DEFAULT_FIELDS } from "../src/lib/certificates/fields";

const db = new PrismaClient();

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `scrypt$${salt}$${hash}`;
}

function crockford(length: number): string {
  const alphabet = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
  const bytes = randomBytes(length);
  let out = "";
  for (let i = 0; i < length; i++) out += alphabet[bytes[i] % 32];
  return out;
}

const W = 1280;
const H = 731;

/** Graphic-only certificate artwork: all type is drawn by the PDF engine. */
function certificateArtworkSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="paper" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#FCFDFB"/>
      <stop offset="0.55" stop-color="#F7F8F5"/>
      <stop offset="1" stop-color="#F1F4EE"/>
    </linearGradient>
    <linearGradient id="rule" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#253819"/>
      <stop offset="1" stop-color="#5B8446"/>
    </linearGradient>
    <radialGradient id="seal" cx="0.5" cy="0.5" r="0.5">
      <stop offset="0" stop-color="#E3ECDC"/>
      <stop offset="1" stop-color="#C8D9BA"/>
    </radialGradient>
  </defs>

  <rect width="${W}" height="${H}" fill="url(#paper)"/>
  <rect x="0" y="0" width="${W}" height="${H}" fill="none" stroke="#253819" stroke-width="3"/>
  <rect x="18" y="18" width="${W - 36}" height="${H - 36}" fill="none" stroke="#253819" stroke-width="1" opacity="0.35"/>
  <rect x="30" y="30" width="${W - 60}" height="${H - 60}" fill="none" stroke="#C5CBC0" stroke-width="0.75" opacity="0.6"/>

  <!-- corner rules -->
  <path d="M18 96 H 96" stroke="#5B8446" stroke-width="3"/>
  <path d="M18 96 V 174" stroke="#5B8446" stroke-width="3"/>
  <path d="M${W - 18} ${H - 96} H ${W - 96}" stroke="#5B8446" stroke-width="3"/>
  <path d="M${W - 18} ${H - 96} V ${H - 174}" stroke="#5B8446" stroke-width="3"/>

  <!-- brand mark: FREVO leaf/monogram -->
  <g transform="translate(72,64)">
    <rect x="0" y="0" width="46" height="46" rx="11" fill="#253819"/>
    <path d="M14 32 C14 22, 22 14, 33 13 C33 24, 25 32, 14 32 Z" fill="#C8D9BA"/>
    <path d="M15 33 L28 20" stroke="#253819" stroke-width="1.6" stroke-linecap="round" opacity="0.55"/>
  </g>

  <!-- decorative accent line under heading -->
  <rect x="112" y="222" width="120" height="4" rx="2" fill="url(#rule)"/>

  <!-- signature line -->
  <path d="M112 612 H 402" stroke="#C5CBC0" stroke-width="1.5"/>
  <path d="M112 646 H 292" stroke="#DDE1D9" stroke-width="1"/>

  <!-- seal -->
  <g transform="translate(1035,150)">
    <circle cx="0" cy="0" r="86" fill="url(#seal)" opacity="0.55"/>
    <circle cx="0" cy="0" r="86" fill="none" stroke="#5B8446" stroke-width="1.5" opacity="0.7"/>
    <circle cx="0" cy="0" r="70" fill="none" stroke="#253819" stroke-width="0.8" opacity="0.35"/>
    <circle cx="0" cy="0" r="54" fill="none" stroke="#5B8446" stroke-width="0.8" opacity="0.45"/>
    <path d="M0 -34 C16 -22, 24 -6, 24 10 C24 24, 12 34, 0 34 C-12 34, -24 24, -24 10 C-24 -6, -16 -22, 0 -34 Z" fill="none" stroke="#253819" stroke-width="1.6" opacity="0.7"/>
    <path d="M0 -18 V 26" stroke="#253819" stroke-width="1.2" opacity="0.45"/>
    <path d="M0 2 L -14 -10 M0 12 L 14 0" stroke="#5B8446" stroke-width="1.2" opacity="0.6"/>
  </g>

  <!-- subtle watermark text area shading -->
  <rect x="0" y="${H - 8}" width="${W}" height="8" fill="#253819" opacity="0.85"/>
</svg>`;
}

async function ensureTemplate(): Promise<string> {
  const svg = certificateArtworkSvg();
  const png = await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toBuffer();
  const sha = createHash("sha256").update(png).digest("hex");

  const existing = await db.certificateTemplate.findFirst({ where: { isDefault: true } });
  if (existing) {
    await db.certificateTemplate.update({
      where: { id: existing.id },
      data: { fileBytes: png, width: W, height: H, fileType: "png", status: "ready" },
    });
    return existing.id;
  }

  const template = await db.certificateTemplate.create({
    data: {
      name: "FREVO Signature — Deep Green",
      status: "ready",
      isDefault: true,
      filePath: "storage/templates/frevo-signature.png",
      fileType: "png",
      fileBytes: png,
      width: W,
      height: H,
      dpi: 96,
      fieldsJson: JSON.stringify(DEFAULT_FIELDS),
      versions: {
        create: {
          version: 1,
          fieldsJson: JSON.stringify(DEFAULT_FIELDS),
          note: "Initial layout",
        },
      },
    },
  });

  const dir = path.join(process.cwd(), "storage", "templates");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "frevo-signature.png"), png);
  console.log(`Template artwork generated (${png.length} bytes, sha ${sha.slice(0, 12)})`);
  return template.id;
}

function hoursFromNow(hours: number): Date {
  return new Date(Date.now() + hours * 3600_000);
}

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * 86_400_000);
}

async function main() {
  console.log("Seeding FREVO…");

  // --- Admin -------------------------------------------------------------
  const adminEmail = process.env.SEED_ADMIN_EMAIL || "admin@frevo.org";
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || "frevo-admin-2026";
  await db.adminUser.upsert({
    where: { email: adminEmail },
    create: {
      email: adminEmail,
      name: "FREVO Admin",
      passwordHash: hashPassword(adminPassword),
      role: "super_admin",
    },
    update: { passwordHash: hashPassword(adminPassword), role: "super_admin", active: true },
  });
  console.log(`Admin: ${adminEmail}`);

  // --- Settings ----------------------------------------------------------
  const settings: Record<string, string> = {
    site_name: "FREVO",
    tagline: "Work Free. Grow Beyond.",
    support_email: "hello@frevo.org",
    sender_name: "FREVO Webinars",
    sender_email: "webinars@frevo.org",
    reply_to: "hello@frevo.org",
    default_timezone: "Europe/London",
    reminder_24h_hours_before: "24",
    start_notice_minutes_before: "10",
    min_attendance_minutes: "30",
    max_batch_size: "10",
    privacy_last_updated: "2026-11-26",
    terms_last_updated: "2026-11-26",
  };
  for (const [key, value] of Object.entries(settings)) {
    await db.appSetting.upsert({ where: { key }, create: { key, value }, update: { value } });
  }

  const templateId = await ensureTemplate();

  // --- Webinars ----------------------------------------------------------
  const webinarSeeds = [
    {
      slug: "building-a-career-you-own",
      title: "Building a Career You Own",
      description:
        "A practical session on designing a career on your own terms. We cover positioning, proof of work, and the small weekly habits that compound into freedom. Includes a live Q&A and a downloadable worksheet.",
      speakerName: "Amara Okafor",
      speakerTitle: "Founder, Northlight Studio",
      startsAt: hoursFromNow(72),
      status: "published",
      dayOfSendHour: 8,
      durationMinutes: 60,
    },
    {
      slug: "pricing-with-confidence",
      title: "Pricing With Confidence",
      description:
        "Stop guessing at rates. This webinar walks through value-based pricing, how to raise prices without losing clients, and the scripts that make the conversation easy.",
      speakerName: "Daniel Reyes",
      speakerTitle: "Independent Pricing Consultant",
      startsAt: hoursFromNow(24 * 9),
      status: "published",
      dayOfSendHour: 9,
      durationMinutes: 45,
    },
    {
      slug: "async-teams-that-actually-work",
      title: "Async Teams That Actually Work",
      description:
        "Remote is not the same as async. Learn the rituals, written artefacts and decision records that let a small team ship without meetings all day.",
      speakerName: "Lena Fischer",
      speakerTitle: "Head of Operations, Tandem",
      startsAt: hoursFromNow(-72),
      status: "completed",
      dayOfSendHour: 9,
      durationMinutes: 60,
    },
    {
      slug: "first-100-customers",
      title: "The First 100 Customers",
      description:
        "A founder-level session on getting from zero to a hundred paying customers without a marketing budget. Channels, offers, and the follow-up system that closes.",
      speakerName: "Priya Nair",
      speakerTitle: "Founder, Ledgerlight",
      startsAt: hoursFromNow(-24 * 14),
      status: "completed",
      dayOfSendHour: 9,
      durationMinutes: 75,
    },
    {
      slug: "writing-that-sells",
      title: "Writing That Sells Without Selling",
      description:
        "Draft coming soon — copy frameworks, structure, and voice for people who dislike marketing.",
      speakerName: "Tom Whitfield",
      speakerTitle: "Copy Lead, Freelance",
      startsAt: hoursFromNow(24 * 21),
      status: "draft",
      dayOfSendHour: 10,
      durationMinutes: 50,
    },
  ];

  const webinarIds: Record<string, string> = {};
  for (const seed of webinarSeeds) {
    const existing = await db.webinar.findUnique({ where: { slug: seed.slug } });
    if (existing) {
      webinarIds[seed.slug] = existing.id;
      continue;
    }
    const webinar = await db.webinar.create({
      data: {
        ...seed,
        timezone: "Europe/London",
        meetingUrl: "https://meet.frevo.org/" + seed.slug,
        templateId,
        registrationDeadline: new Date(seed.startsAt.getTime() - 3600_000),
        minAttendanceMinutes: 30,
        startNoticeMinutes: 10,
      },
    });
    webinarIds[seed.slug] = webinar.id;
  }

  // --- Registrations + attendance ---------------------------------------
  const people = [
    ["Amara", "Okafor", "amara.okafor@example.com"],
    ["Daniel", "Reyes", "daniel.reyes@example.com"],
    ["Lena", "Fischer", "lena.fischer@example.com"],
    ["Priya", "Nair", "priya.nair@example.com"],
    ["Tom", "Whitfield", "tom.whitfield@example.com"],
    ["Sofia", "Marchetti", "sofia.marchetti@example.com"],
    ["Noah", "Bergman", "noah.bergman@example.com"],
    ["Chidi", "Adeyemi", "chidi.adeyemi@example.com"],
    ["Hana", "Sato", "hana.sato@example.com"],
    ["Marcus", "Bell", "marcus.bell@example.com"],
    ["Elena", "Petrova", "elena.petrova@example.com"],
    ["Owen", "Clarke", "owen.clarke@example.com"],
  ];

  async function seedRegistrations(slug: string, count: number, opts: { past: boolean }) {
    const webinarId = webinarIds[slug];
    const existing = await db.registration.count({ where: { webinarId } });
    if (existing > 0) return;

    for (let i = 0; i < count; i++) {
      const [first, last, email] = people[i % people.length];
      const uniqueEmail = i >= people.length ? email.replace("@", `${i}@`) : email;
      const attended = opts.past && i % 4 !== 3;
      const minutes = attended ? 34 + ((i * 7) % 40) : i % 5 === 0 ? 12 : null;

      const reg = await db.registration.create({
        data: {
          code: `FRV-R-${crockford(8)}`,
          webinarId,
          firstName: first,
          lastName: last,
          email: uniqueEmail,
          emailNormalized: uniqueEmail.toLowerCase(),
          consentAt: daysAgo(opts.past ? 20 : 2),
          status: "confirmed",
          approvalStatus: opts.past ? (attended ? "approved" : "pending") : "pending",
          attendanceStatus: opts.past ? (attended ? "attended" : "absent") : "unknown",
          minutesAttended: minutes,
          createdAt: daysAgo(opts.past ? 18 : 1),
        },
      });

      if (!opts.past) continue;

      // Issued certificates for the first few eligible participants.
      if (attended && i < 4) {
        const certCode = `FRV-C-${new Date().getFullYear()}-${crockford(8)}`;
        const version = await db.templateVersion.findFirst({
          where: { templateId },
          orderBy: { version: "desc" },
        });
        if (!version) continue;
        await db.certificate.create({
          data: {
            certificateId: certCode,
            registrationId: reg.id,
            webinarId,
            templateId,
            templateVersionId: version.id,
            templateVersion: version.version,
            participantName: `${first} ${last}`,
            webinarTitle: webinarSeeds.find((w) => w.slug === slug)!.title,
            issueDate: daysAgo(2),
            filePath: `storage/certificates/${certCode}.pdf`,
            sha256: createHash("sha256").update(certCode).digest("hex"),
            verifyUrl: `/verify/${certCode}`,
            supportEmail: "hello@frevo.org",
            status: "active",
            emailedAt: i < 2 ? daysAgo(2) : null,
          },
        });
      }
    }
  }

  await seedRegistrations("async-teams-that-actually-work", 9, { past: true });
  await seedRegistrations("first-100-customers", 7, { past: true });
  await seedRegistrations("building-a-career-you-own", 6, { past: false });
  await seedRegistrations("pricing-with-confidence", 4, { past: false });

  // --- Notification schedules -------------------------------------------
  for (const slug of ["building-a-career-you-own", "pricing-with-confidence"]) {
    const webinar = await db.webinar.findUnique({ where: { id: webinarIds[slug] } });
    if (!webinar) continue;
    const existing = await db.notificationSchedule.count({ where: { webinarId: webinar.id } });
    if (existing > 0) continue;
    const start = webinar.startsAt;
    const specs: Array<[string, Date]> = [
      ["confirmation", new Date()],
      ["reminder_24h", new Date(start.getTime() - 24 * 3600_000)],
      ["day_of", new Date(start.getTime() - 8 * 3600_000)],
      ["start_notice", new Date(start.getTime() - 10 * 60_000)],
    ];
    for (const [kind, scheduledFor] of specs) {
      await db.notificationSchedule.create({
        data: { webinarId: webinar.id, kind, scheduledFor, status: "pending" },
      });
    }
  }

  // --- A little delivery history ----------------------------------------
  const confirmedRegs = await db.registration.findMany({ take: 6, include: { webinar: true } });
  for (const reg of confirmedRegs) {
    const dedupeKey = `confirmation:${reg.id}`;
    const already = await db.emailJob.findUnique({ where: { dedupeKey } });
    if (already) continue;
    const batch = await db.emailBatch.create({
      data: {
        webinarId: reg.webinarId,
        kind: "confirmation",
        status: "completed",
        totalCount: 1,
        sentCount: 1,
        scheduledFor: reg.createdAt,
        createdAt: reg.createdAt,
      },
    });
    const job = await db.emailJob.create({
      data: {
        batchId: batch.id,
        webinarId: reg.webinarId,
        registrationId: reg.id,
        kind: "confirmation",
        toEmail: reg.email,
        toName: `${reg.firstName} ${reg.lastName}`,
        subject: `You're registered: ${reg.webinar.title}`,
        status: "sent",
        provider: "console",
        providerMessageId: `sim_${crockford(10)}`,
        fromEmail: "webinars@frevo.org",
        attempts: 1,
        sentAt: reg.createdAt,
        createdAt: reg.createdAt,
        dedupeKey: `confirmation:${reg.id}`,
      },
    });
    await db.emailEvent.create({
      data: { jobId: job.id, type: "sent", payload: JSON.stringify({ provider: "console" }) },
    });
  }

  console.log(`Webinars: ${Object.keys(webinarIds).length}`);
  console.log(`Registrations: ${await db.registration.count()}`);
  console.log(`Certificates: ${await db.certificate.count()}`);
  console.log("Seed complete.");
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
