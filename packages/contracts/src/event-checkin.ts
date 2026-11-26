import { z } from "zod";
import { PresentMemberSchema } from "./attendance.js";

export const EventDetailsSchema = z.object({
  title: z.string().min(1).max(100),
  roleId: z.string(),
  roleNameSnapshot: z.string(),
  // Null only for the instant between creating the meeting and posting its check-in message.
  messageId: z.string().nullable(),
});
export type EventDetails = z.infer<typeof EventDetailsSchema>;

export const EventCheckinSchema = z.object({
  discordUserId: z.string(),
  usernameSnapshot: z.string(),
  name: z.string(),
  email: z.string(),
  checkedInAt: z.coerce.date(),
});
export type EventCheckin = z.infer<typeof EventCheckinSchema>;

export const CheckinNameSchema = z
  .string()
  .trim()
  .min(1, "Enter your name.")
  .max(100, "Your name can be at most 100 characters.");

// The first-character rule keeps formula prefixes (= + - @) out of the roster, which ends up in spreadsheets.
export const CheckinEmailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .max(254, "That email address is too long.")
  .email("Enter a valid email address, like name@example.com.")
  .regex(/^[a-z0-9]/, "Enter a valid email address, like name@example.com.");

export const SubmitCheckinDto = z.object({
  discordUserId: z.string(),
  usernameSnapshot: z.string(),
  name: CheckinNameSchema,
  email: CheckinEmailSchema,
  observedAt: z.coerce.date(),
});
export type SubmitCheckinDto = z.infer<typeof SubmitCheckinDto>;

export const StartEventDto = z.object({
  guildId: z.string(),
  title: z.string().trim().min(1).max(100),
  roleId: z.string(),
  roleNameSnapshot: z.string(),
  voiceChannelId: z.string(),
  startedBy: z.string(),
  presentMembers: z.array(PresentMemberSchema),
  observedAt: z.coerce.date(),
});
export type StartEventDto = z.infer<typeof StartEventDto>;

export const SetEventMessageDto = z.object({
  messageId: z.string(),
});
export type SetEventMessageDto = z.infer<typeof SetEventMessageDto>;
