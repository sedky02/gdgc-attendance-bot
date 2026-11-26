import { PermissionFlagsBits, SlashCommandBuilder, type ChatInputCommandInteraction } from "discord.js";
import { apiClient } from "../../services/api-client.js";
import { untrackMeeting } from "../../services/reconciler.js";
import { untrackRosterMessage } from "../../services/roster-message.js";
import { findLiveMeetingForInteraction } from "../../utils/find-live-meeting.js";
import { closeCheckinMessage } from "../../interactions/event-checkin/checkin-message.js";
import { resolveMeetingTitle } from "../../utils/meeting-title.js";
import { reportEmbed } from "../../ui/embeds/report.embed.js";
import { replyWithError } from "../../ui/reply-error.js";

export const data = new SlashCommandBuilder()
  .setName("end-meeting")
  .setDescription("End the active meeting")
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents);

export async function execute(interaction: ChatInputCommandInteraction) {
  // Public — the final attendance report is meant for the whole channel,
  // not just whoever ran the command.
  const meeting = await findLiveMeetingForInteraction(interaction, ["ACTIVE", "PAUSED"], { ephemeral: false });
  if (!meeting) return;

  try {
    await apiClient.meetings.end(meeting.id, { endedBy: interaction.user.id, observedAt: new Date() });
    untrackMeeting(meeting.id);

    const [report, title] = await Promise.all([apiClient.meetings.getReport(meeting.id), resolveMeetingTitle(meeting)]);

    untrackRosterMessage(meeting.id);

    if (meeting.event) {
      const roster = await apiClient.checkins.list(meeting.id);
      await closeCheckinMessage(interaction.client, meeting, `This event has ended. ${roster.length} checked in.`);
    }

    await interaction.editReply({ content: null, embeds: [reportEmbed(title, report)], components: [] });
  } catch (error) {
    await replyWithError(interaction, error, { mode: "editReply", fallbackMessage: "Something went wrong." });
  }
}
