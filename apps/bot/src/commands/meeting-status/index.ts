import { PermissionFlagsBits, SlashCommandBuilder, type ChatInputCommandInteraction } from "discord.js";
import { apiClient } from "../../services/api-client.js";
import { findLiveMeetingForInteraction } from "../../utils/find-live-meeting.js";
import { resolveMeetingTitle } from "../../utils/meeting-title.js";
import { eventStatusEmbed } from "../../ui/embeds/event-status.embed.js";
import { rosterEmbed } from "../../ui/embeds/roster.embed.js";
import { replyWithError } from "../../ui/reply-error.js";

export const data = new SlashCommandBuilder()
  .setName("meeting-status")
  .setDescription("Show who is currently in the live meeting");

export async function execute(interaction: ChatInputCommandInteraction) {
  // The reply is deferred privately because whether it may be public depends on
  // the meeting, which isn't known until it has been looked up.
  const meeting = await findLiveMeetingForInteraction(interaction, ["ACTIVE", "PAUSED"], { ephemeral: true });
  if (!meeting) return;

  try {
    const report = await apiClient.meetings.getReport(meeting.id);

    if (meeting.event) {
      // Only the person who ran the command sees this, and only managers may: it lists who checked in.
      if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageEvents)) {
        await interaction.editReply("Only people who can manage events can see an event's check-ins.");
        return;
      }
      const roster = await apiClient.checkins.list(meeting.id);
      await interaction.editReply({ content: null, embeds: [eventStatusEmbed(meeting.event.title, report, roster)], components: [] });
      return;
    }

    // Public — this is meant to be a shared status check for the whole
    // channel, not a private lookup for whoever ran the command.
    const title = await resolveMeetingTitle(meeting);
    await interaction.deleteReply();
    await interaction.followUp({ embeds: [rosterEmbed(title, report)] });
  } catch (error) {
    await replyWithError(interaction, error, { mode: "editReply", fallbackMessage: "Something went wrong." });
  }
}

