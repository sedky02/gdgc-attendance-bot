import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, type Client } from "discord.js";
import type { Meeting } from "@meeting-system/contracts";
import { logger } from "../../logger.js";
import { buildCheckinButtonId } from "./custom-ids.js";

const OPEN_COLOR = 0x5865f2;
const CLOSED_COLOR = 0x94a3b8;

export function openCheckinMessage(meetingId: string, title: string, roleId: string) {
  return {
    embeds: [
      new EmbedBuilder()
        .setTitle(title)
        .setDescription(`Press **Check in** and enter your name and email to record your attendance. You'll get the <@&${roleId}> role.`)
        .setColor(OPEN_COLOR),
    ],
    components: [
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder().setCustomId(buildCheckinButtonId(meetingId)).setLabel("Check in").setStyle(ButtonStyle.Primary),
      ),
    ],
  };
}

export function closedCheckinMessage(meetingId: string, title: string, summary: string) {
  return {
    embeds: [new EmbedBuilder().setTitle(title).setDescription(summary).setColor(CLOSED_COLOR)],
    components: [
      new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(buildCheckinButtonId(meetingId))
          .setLabel("Check-in closed")
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(true),
      ),
    ],
  };
}

/**
 * Turns the check-in button into a disabled one with a closing note. Best
 * effort: the message may have been deleted or the bot may have lost access,
 * and neither should fail ending the event.
 */
export async function closeCheckinMessage(client: Client, meeting: Meeting, summary: string): Promise<void> {
  const messageId = meeting.event?.messageId;
  if (!meeting.event || !messageId) {
    return;
  }

  try {
    const channel = await client.channels.fetch(meeting.voiceChannelIds[0]);
    if (!channel?.isTextBased()) {
      return;
    }
    const message = await channel.messages.fetch(messageId);
    await message.edit(closedCheckinMessage(meeting.id, meeting.event.title, summary));
  } catch (error) {
    logger.warn({ err: error, meetingId: meeting.id }, "Couldn't close the check-in message");
  }
}
