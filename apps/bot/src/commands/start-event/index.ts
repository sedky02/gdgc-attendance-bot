import {
  MessageFlags,
  PermissionFlagsBits,
  SlashCommandBuilder,
  type ChatInputCommandInteraction,
} from "discord.js";
import type { PresentMember } from "@meeting-system/contracts";
import { apiClient } from "../../services/api-client.js";
import { trackMeeting, untrackMeeting } from "../../services/reconciler.js";
import { successEmbed } from "../../ui/embeds/success.embed.js";
import { replyWithError } from "../../ui/reply-error.js";
import { openCheckinMessage } from "../../interactions/event-checkin/checkin-message.js";
import { findEventSetupProblem } from "../../utils/event-setup-check.js";
import { replyGuildOnlyError } from "../../utils/interaction-guards.js";
import { logger } from "../../logger.js";

export const data = new SlashCommandBuilder()
  .setName("start-event")
  .setDescription("Start an event in this voice channel's chat where attendees check in with their name and email")
  .setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents)
  .addStringOption((option) =>
    option.setName("title").setDescription("What the event is called").setRequired(true).setMaxLength(100),
  )
  .addRoleOption((option) =>
    option.setName("role").setDescription("Role given to everyone who checks in").setRequired(true),
  );

export async function execute(interaction: ChatInputCommandInteraction) {
  if (!interaction.inGuild()) {
    await replyGuildOnlyError(interaction);
    return;
  }

  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  try {
    const guild = await interaction.client.guilds.fetch(interaction.guildId);
    const channel = interaction.channel ?? (await interaction.client.channels.fetch(interaction.channelId));
    if (!channel || !channel.isVoiceBased()) {
      await interaction.editReply("Run /start-event in the text chat of the voice or stage channel hosting the event.");
      return;
    }

    const title = interaction.options.getString("title", true).trim();
    const role = interaction.options.getRole("role", true);

    const me = await guild.members.fetchMe();
    const problem = findEventSetupProblem({
      guildId: guild.id,
      role: { id: role.id, managed: role.managed, position: role.position },
      bot: { canManageRoles: me.permissions.has(PermissionFlagsBits.ManageRoles), topRolePosition: me.roles.highest.position },
      botCanPostInChannel:
        channel
          .permissionsFor(me)
          ?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks]) ?? false,
    });
    if (problem) {
      await interaction.editReply(problem);
      return;
    }

    const presentMembers: PresentMember[] = channel.members
      .filter((member) => !member.user.bot)
      .map((member) => ({
        discordUserId: member.id,
        usernameSnapshot: member.user.username,
        displayNameSnapshot: member.displayName,
      }));

    const meeting = await apiClient.meetings.startEvent({
      guildId: guild.id,
      title,
      roleId: role.id,
      roleNameSnapshot: role.name,
      voiceChannelId: channel.id,
      startedBy: interaction.user.id,
      presentMembers,
      observedAt: new Date(),
    });
    trackMeeting(meeting.id, guild.id, meeting.voiceChannelIds);

    try {
      const message = await channel.send(openCheckinMessage(meeting.id, title, role.id));
      await apiClient.meetings.setEventMessage(meeting.id, { messageId: message.id });
    } catch (error) {
      // Without a check-in message the event can't collect anything, so don't leave it live.
      logger.error({ err: error, meetingId: meeting.id, discordUserId: interaction.user.id }, "Failed to post the check-in message");
      untrackMeeting(meeting.id);
      await apiClient.meetings
        .cancel(meeting.id, {
          cancelledBy: interaction.user.id,
          cancelReason: "The check-in message could not be posted",
          observedAt: new Date(),
        })
        .catch(() => undefined);
      throw new Error("I couldn't post the check-in message here, so the event was not started.");
    }

    await interaction.editReply({
      embeds: [
        successEmbed(
          `Started "${title}"`,
          [
            `Channel: ${channel.name}`,
            `Everyone who checks in gets <@&${role.id}>.`,
            "Use /meeting-status to see who is in the channel and who has checked in, and /end-meeting to finish.",
          ].join("\n"),
        ),
      ],
    });
  } catch (error) {
    await replyWithError(interaction, error, { mode: "editReply", swallow: true, fallbackMessage: "Something went wrong." });
  }
}

