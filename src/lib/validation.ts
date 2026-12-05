import { z } from "zod";

export const registrationSchema = z.object({
  webinarId: z.string().min(1),
  firstName: z.string().trim().min(1, "First name is required").max(80),
  lastName: z.string().trim().min(1, "Last name is required").max(80),
  email: z.string().trim().email("Enter a valid email address").max(254),
  consent: z.literal(true, { message: "برای ثبت‌نام باید با شرایط استفاده موافقت کنید." }),
  // Honeypot: must stay empty.
  company: z.string().max(0).optional().default(""),
});

export const contactSchema = z.object({
  name: z.string().trim().min(1).max(120),
  email: z.string().trim().email().max(254),
  message: z.string().trim().min(10, "Please add a little more detail").max(4000),
  company: z.string().max(0).optional().default(""),
});

export const webinarSchema = z.object({
  title: z.string().trim().min(3).max(160),
  slug: z
    .string()
    .trim()
    .min(3)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use lowercase letters, numbers and hyphens"),
  description: z.string().trim().max(8000).default(""),
  speakerName: z.string().trim().max(120).default(""),
  speakerTitle: z.string().trim().max(160).default(""),
  startsAt: z.string().min(1),
  durationMinutes: z.coerce.number().int().min(5).max(600),
  timezone: z.string().trim().min(1).max(64),
  meetingUrl: z.string().trim().max(500).default(""),
  registrationDeadline: z.string().optional().nullable(),
  status: z.enum(["draft", "published", "completed", "archived"]),
  templateId: z.string().optional().nullable(),
  dayOfSendHour: z.coerce.number().int().min(0).max(23).default(9),
  startNoticeMinutes: z.coerce.number().int().min(1).max(240).default(10),
  minAttendanceMinutes: z.coerce.number().int().min(0).max(600).default(30),
});

export const attendanceSchema = z.object({
  updates: z
    .array(
      z.object({
        registrationId: z.string().min(1),
        status: z.enum(["unknown", "attended", "absent"]).optional(),
        approval: z.enum(["pending", "approved", "rejected"]).optional(),
        minutesAttended: z.number().int().min(0).max(10000).nullable().optional(),
      })
    )
    .min(1)
    .max(500),
});

export const settingsSchema = z.object({
  site_name: z.string().trim().min(1).max(80).optional(),
  tagline: z.string().trim().max(160).optional(),
  support_email: z.string().trim().email().max(254).optional(),
  sender_name: z.string().trim().min(1).max(120).optional(),
  sender_email: z.string().trim().email().max(254).optional(),
  reply_to: z.string().trim().email().max(254).optional(),
  default_timezone: z.string().trim().min(1).max(64).optional(),
  reminder_24h_hours_before: z.coerce.number().int().min(1).max(168).optional(),
  start_notice_minutes_before: z.coerce.number().int().min(1).max(240).optional(),
  min_attendance_minutes: z.coerce.number().int().min(0).max(600).optional(),
  max_batch_size: z.coerce.number().int().min(1).max(10).optional(),
});

export type RegistrationInput = z.infer<typeof registrationSchema>;
export type WebinarInput = z.infer<typeof webinarSchema>;
