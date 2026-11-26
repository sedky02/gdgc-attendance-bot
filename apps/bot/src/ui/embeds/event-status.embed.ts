import { EmbedBuilder } from "discord.js";
import type { EventCheckin, MeetingReport } from "@meeting-system/contracts";
import { EMBED_FIELD_VALUE_LIMIT, fitLines } from "./embed-limits.js";

const STATUS_LABEL = { ACTIVE: "Live", PAUSED: "Paused", COMPLETED: "Ended", CANCELLED: "Cancelled" } as const;

const listOrNobody = (lines: string[]) => (lines.length > 0 ? fitLines(lines, EMBED_FIELD_VALUE_LIMIT).join("\n") : "_Nobody._");

/**
 * Voice presence next to the check-in roster, for the manager who asked. Names
 * only: emails stay in the dashboard rather than in a Discord message.
 */
export function eventStatusEmbed(title: string, report: MeetingReport, roster: EventCheckin[]): EmbedBuilder {
  const checkedInIds = new Set(roster.map((entry) => entry.discordUserId));
  const inChannel = report.attendance.filter((attendee) => attendee.sessions.some((session) => session.leftAt === null));
  const inChannelNotCheckedIn = inChannel.filter((attendee) => !checkedInIds.has(attendee.discordUserId));

  return new EmbedBuilder()
    .setTitle(title)
    .setDescription(`${STATUS_LABEL[report.meeting.status]} · In the channel ${inChannel.length} · Checked in ${roster.length}`)
    .addFields(
      { name: `Checked in (${roster.length})`, value: listOrNobody(roster.map((entry) => entry.name)) },
      {
        name: `In the channel, not checked in (${inChannelNotCheckedIn.length})`,
        value: listOrNobody(inChannelNotCheckedIn.map((attendee) => attendee.displayNameSnapshot)),
      },
    )
    .setTimestamp(new Date());
}
