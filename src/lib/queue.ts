import { db } from "@/lib/db";
import { sendEmail, isLiveEmail } from "@/lib/email/send";
import { renderEmail, EmailKind } from "@/lib/email/templates";
import { addHours, addMinutes, localHour, zonedParts, zonedTimeToUtc } from "@/lib/dates";
import { getSettings } from "@/lib/settings";

export const MAX_BATCH_SIZE = 10;

/**
 * Build the notification schedule for a webinar (FR-D).
 * Rules:
 *  - confirmation: at registration time
 *  - reminder_24h: 24h before start, skipped if the registration happened
 *    less than `reminderLeadHours` before start
 *  - day_of: local hour `dayOfSendHour` in the webinar timezone, skipped if
 *    that instant already passed or is within 2h of start
 *  - start_notice: N minutes before start
 */
export async function planSchedules(webinarId: string): Promise<number> {
  const webinar = await db.webinar.findUnique({ where: { id: webinarId } });
  if (!webinar) return 0;

  const settings = await getSettings();
  const reminderHours = Number(settings.reminder_24h_hours_before) || 24;
  const startNotice = webinar.startNoticeMinutes || Number(settings.start_notice_minutes_before) || 10;

  const now = new Date();
  const start = webinar.startsAt;
  const { year, month, day } = zonedParts(start, webinar.timezone);
  let dayOf = zonedTimeToUtc(year, month, day, webinar.dayOfSendHour, 0, webinar.timezone);
  if (dayOf >= start) dayOf = addHours(start, -2);

  const specs: Array<{ kind: EmailKind; at: Date; skipBefore: Date | null }> = [
    { kind: "confirmation", at: now, skipBefore: null },
    { kind: "reminder_24h", at: addHours(start, -reminderHours), skipBefore: now },
    { kind: "day_of", at: dayOf, skipBefore: now },
    { kind: "start_notice", at: addMinutes(start, -startNotice), skipBefore: now },
  ];

  await db.notificationSchedule.deleteMany({
    where: { webinarId, sentAt: null },
  });

  let created = 0;
  for (const spec of specs) {
    if (spec.at < now && spec.kind !== "confirmation") continue;
    await db.notificationSchedule.create({
      data: {
        webinarId,
        kind: spec.kind,
        scheduledFor: spec.at,
        status: "pending",
      },
    });
    created++;
  }
  return created;
}

/** Registrations that should receive a given notification kind. */
export async function audienceFor(webinarId: string, kind: EmailKind) {
  const base = { webinarId, status: { in: ["confirmed", "waitlisted"] as string[] } };
  if (kind === "certificate") {
    return db.registration.findMany({
      where: { webinarId, approvalStatus: "approved", attendanceStatus: "attended" },
      include: { certificate: true },
    });
  }
  return db.registration.findMany({ where: base, include: { certificate: true } });
}

type EnqueueParams = {
  webinarId: string;
  kind: EmailKind;
  registrationIds?: string[];
  scheduleId?: string | null;
  resendOfId?: string | null;
  reason?: string | null;
  createdById?: string | null;
  sendAt?: Date;
};

/** Create a batch + one job per recipient (individual emails, never BCC). */
export async function enqueueBatch(params: EnqueueParams) {
  const webinar = await db.webinar.findUnique({ where: { id: params.webinarId } });
  if (!webinar) throw new Error("Webinar not found");

  const recipients = params.registrationIds?.length
    ? await db.registration.findMany({
        where: { id: { in: params.registrationIds }, webinarId: params.webinarId },
        include: { certificate: true },
      })
    : await audienceFor(params.webinarId, params.kind);

  if (recipients.length === 0) return { batchId: null, jobs: 0 };

  const batch = await db.emailBatch.create({
    data: {
      webinarId: params.webinarId,
      kind: params.kind,
      status: params.sendAt && params.sendAt > new Date() ? "scheduled" : "queued",
      scheduledFor: params.sendAt ?? new Date(),
      totalCount: recipients.length,
      createdById: params.createdById ?? null,
      resendOfId: params.resendOfId ?? null,
      reason: params.reason ?? null,
      scheduleId: params.scheduleId ?? null,
    },
  });

  const settings = await getSettings();
  for (const registration of recipients) {
    await db.emailJob.create({
      data: {
        batchId: batch.id,
        webinarId: params.webinarId,
        registrationId: registration.id,
        kind: params.kind,
        toEmail: registration.email,
        toName: `${registration.firstName} ${registration.lastName}`.trim(),
        status: "queued",
        provider: isLiveEmail() ? "resend" : "console",
        fromEmail: settings.sender_email,
        maxAttempts: 3,
        // Duplicate prevention is enforced by the unique constraint below.
        dedupeKey:
          params.kind === "certificate" && registration.certificate
            ? `${params.kind}:${registration.certificate.id}`
            : null,
      },
    });
  }

  return { batchId: batch.id, jobs: recipients.length };
}

/** Process queued jobs. Returns a summary of what happened. */
export async function processQueue(limit = MAX_BATCH_SIZE): Promise<{
  processed: number;
  sent: number;
  failed: number;
  skipped: number;
}> {
  const settings = await getSettings();
  const now = new Date();

  const jobs = await db.emailJob.findMany({
    where: {
      status: { in: ["queued", "sending"] },
      OR: [{ nextAttemptAt: null }, { nextAttemptAt: { lte: now } }],
      batch: { OR: [{ scheduledFor: null }, { scheduledFor: { lte: now } }] },
    },
    include: {
      registration: { include: { certificate: true, webinar: true } },
      webinar: true,
    },
    orderBy: { createdAt: "asc" },
    take: Math.min(limit, MAX_BATCH_SIZE),
  });

  let sent = 0;
  let failed = 0;
  let skipped = 0;

  const suppressed = new Set(
    (await db.suppression.findMany({ select: { email: true } })).map((s) => s.email.toLowerCase())
  );

  for (const job of jobs) {
    if (suppressed.has(job.toEmail.toLowerCase())) {
      await db.emailJob.update({
        where: { id: job.id },
        data: { status: "cancelled", errorMessage: "Recipient is suppressed (bounce/complaint/unsubscribe)" },
      });
      skipped++;
      continue;
    }

    await db.emailJob.update({
      where: { id: job.id },
      data: { status: "sending", attempts: { increment: 1 }, lastAttemptAt: now },
    });

    const webinar = job.webinar;
    const registration = job.registration;
    const baseUrl = process.env.APP_ORIGIN || "http://localhost:3000";

    const rendered = renderEmail({
      kind: job.kind as EmailKind,
      participantName: job.toName || "there",
      webinarTitle: webinar.title,
      webinarDescription: webinar.description,
      speakerName: webinar.speakerName,
      startsAt: webinar.startsAt,
      durationMinutes: webinar.durationMinutes,
      timezone: webinar.timezone,
      meetingUrl: webinar.meetingUrl,
      registrationCode: registration?.code ?? null,
      certificateId: registration?.certificate?.certificateId ?? null,
      certificateUrl: registration?.certificate
        ? `${baseUrl}/verify/${registration.certificate.certificateId}`
        : null,
      supportEmail: settings.support_email,
      siteName: settings.site_name,
      siteUrl: baseUrl,
    });

    const result = await sendEmail({
      to: job.toEmail,
      subject: rendered.subject,
      html: rendered.html,
      text: rendered.text,
      fromName: settings.sender_name,
      fromEmail: settings.sender_email,
      replyTo: settings.reply_to,
      idempotencyKey: job.dedupeKey ?? `job_${job.id}`,
    });

    if (result.ok) {
      await db.emailJob.update({
        where: { id: job.id },
        data: {
          status: "sent",
          provider: result.provider,
          providerMessageId: result.providerId,
          sentAt: new Date(),
          errorMessage: null,
          subject: rendered.subject,
        },
      });
      await db.emailEvent.create({
        data: { jobId: job.id, type: "sent", payload: JSON.stringify({ provider: result.provider }) },
      });
      sent++;
    } else {
      const jobRow = await db.emailJob.findUnique({ where: { id: job.id } });
      const attempts = jobRow?.attempts ?? 1;
      const canRetry = result.retryable && attempts < (jobRow?.maxAttempts ?? 3);
      await db.emailJob.update({
        where: { id: job.id },
        data: {
          status: canRetry ? "queued" : "failed",
          errorMessage: result.error,
          nextAttemptAt: canRetry ? addMinutes(new Date(), 5 * attempts) : null,
        },
      });
      await db.emailEvent.create({
        data: {
          jobId: job.id,
          type: canRetry ? "retry_scheduled" : "failed",
          payload: JSON.stringify({ error: result.error, attempts }),
        },
      });
      failed++;
    }
  }

  // Roll up batch counters.
  const batchIds = [...new Set(jobs.map((j) => j.batchId))].filter((id): id is string => Boolean(id));
  for (const batchId of batchIds) {
    const [total, ok, bad] = await Promise.all([
      db.emailJob.count({ where: { batchId } }),
      db.emailJob.count({ where: { batchId, status: "sent" } }),
      db.emailJob.count({ where: { batchId, status: "failed" } }),
    ]);
    const status = ok + bad >= total ? (bad === 0 ? "completed" : "completed_with_errors") : "sending";
    await db.emailBatch.update({
      where: { id: batchId },
      data: { sentCount: ok, failedCount: bad, totalCount: total, status },
    });
  }

  return { processed: jobs.length, sent, failed, skipped };
}

/** Cron tick: fire due schedules, then drain the queue. */
export async function runSchedulerTick() {
  const now = new Date();
  const due = await db.notificationSchedule.findMany({
    where: { status: "pending", scheduledFor: { lte: now } },
    take: 25,
  });

  let enqueued = 0;
  for (const schedule of due) {
    const { jobs } = await enqueueBatch({
      webinarId: schedule.webinarId,
      kind: schedule.kind as EmailKind,
      scheduleId: schedule.id,
    });
    await db.notificationSchedule.update({
      where: { id: schedule.id },
      data: { status: jobs > 0 ? "sent" : "skipped", sentAt: now },
    });
    enqueued += jobs;
  }

  const queue = await processQueue(MAX_BATCH_SIZE);
  return { schedulesFired: due.length, jobsEnqueued: enqueued, ...queue };
}

export async function retryJob(jobId: string) {
  await db.emailJob.update({
    where: { id: jobId },
    data: { status: "queued", nextAttemptAt: null, errorMessage: null },
  });
  return processQueue(MAX_BATCH_SIZE);
}
