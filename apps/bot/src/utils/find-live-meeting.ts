import {
  ActionRowBuilder,
  ComponentType,
  MessageFlags,
  StringSelectMenuBuilder,
  type ChatInputCommandInteraction,
  type ModalSubmitInteraction,
} from "discord.js";
import type { Meeting } from "@meeting-system/contracts";
import { apiClient } from "../services/api-client.js";
import { DEFAULT_SELECT_TIMEOUT_MS } from "../ui/constants.js";
import { replyGuildOnlyError } from "./interaction-guards.js";
import { logger } from "../logger.js";

type ResolvableInteraction = ChatInputCommandInteraction | ModalSubmitInteraction;

const SELECT_ID = "find-live-meeting-select";

/**
 * A voice channel's text chat shares the channel's id, so a command typed
 * there targets that channel's meeting even if the caller isn't connected.
 * That's the more explicit signal, so it wins over where the caller is
 * sitting in voice.
 */
export function pickMeetingForChannels(
  candidates: readonly Meeting[],
  channels: { chatChannelId: string | null; voiceChannelId: string | null },
): Meeting | undefined {
  const chatChannelId = channels.chatChannelId;
  const inChat = chatChannelId ? candidates.find((meeting) => meeting.voiceChannelIds.includes(chatChannelId)) : undefined;
  if (inChat) {
    return inChat;
  }
  const voiceChannelId = channels.voiceChannelId;
  return voiceChannelId ? candidates.find((meeting) => meeting.voiceChannelIds.includes(voiceChannelId)) : undefined;
}

/**
 * Resolves which meeting a lifecycle command (/pause, /resume, /end, /cancel)
 * should act on. Prefers the meeting running in the caller's current voice
 * channel; falls back to a select menu over all matching live meetings so a
 * manager acting from outside voice (or the wrong channel) isn't stuck.
 *
 * Always leaves `interaction` deferred (ephemeral) by the time it returns, so
 * callers can uniformly finish with `interaction.editReply(...)` regardless
 * of which path was taken. Returns null if there's nothing to act on or the
 * user didn't complete the selection — the reply has already been sent.
 */
export async function findLiveMeetingForInteraction(
  interaction: ResolvableInteraction,
  requiredStatuses: readonly Meeting["status"][],
  options: { ephemeral?: boolean } = {},
): Promise<Meeting | null> {
  if (!interaction.inGuild()) {
    await replyGuildOnlyError(interaction);
    return null;
  }

  const ephemeral = options.ephemeral ?? true;
  await interaction.deferReply(ephemeral ? { flags: MessageFlags.Ephemeral } : {});

  const liveMeetings = await apiClient.meetings.listActive(interaction.guildId);
  const candidates = liveMeetings.filter((meeting) => requiredStatuses.includes(meeting.status));

  let guild;
  try {
    guild = await interaction.client.guilds.fetch(interaction.guildId);
  } catch (error) {
    logger.error(
      { err: error, guildId: interaction.guildId, discordUserId: interaction.user.id },
      "Failed to fetch guild while resolving live meeting",
    );
    await interaction.editReply("Couldn't reach this server — try again in a moment.").catch(() => undefined);
    return null;
  }
  const member = await guild.members.fetch(interaction.user.id);
  const direct = pickMeetingForChannels(candidates, {
    chatChannelId: interaction.channelId,
    voiceChannelId: member.voice.channelId,
  });
  if (direct) {
    return direct;
  }

  if (candidates.length === 0) {
    await interaction.editReply("There's no meeting in that state to act on right now.");
    return null;
  }

  const row = new ActionRowBuilder<StringSelectMenuBuilder>().addComponents(
    new StringSelectMenuBuilder()
      .setCustomId(SELECT_ID)
      .setPlaceholder("Select a meeting")
      .addOptions(
        candidates.map((meeting) => ({
          label: `${meeting.event?.title ?? meeting.voiceChannelIds.join(", ")} — ${meeting.status}`,
          value: meeting.id,
        })),
      ),
  );

  await interaction.editReply({ content: "Which meeting?", components: [row] });
  const promptMessage = await interaction.fetchReply();

  try {
    const select = await promptMessage.awaitMessageComponent({
      filter: (i) => i.customId === SELECT_ID && i.user.id === interaction.user.id,
      componentType: ComponentType.StringSelect,
      time: DEFAULT_SELECT_TIMEOUT_MS,
    });

    const chosen = candidates.find((meeting) => meeting.id === select.values[0]);
    if (!chosen) {
      await select.update({ content: "That meeting is no longer available.", components: [] });
      return null;
    }

    await select.deferUpdate();
    return chosen;
  } catch {
    await interaction.editReply({ content: "Timed out waiting for a selection.", components: [] }).catch(() => undefined);
    return null;
  }
}
