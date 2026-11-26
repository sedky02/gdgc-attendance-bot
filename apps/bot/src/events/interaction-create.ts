import { MessageFlags, type Client } from "discord.js";
import { commands } from "../client.js";
import { logger } from "../logger.js";
import { handleCheckinButton, handleCheckinModalSubmit } from "../interactions/event-checkin/handlers.js";
import { parseCheckinButtonId, parseCheckinModalId } from "../interactions/event-checkin/custom-ids.js";

export function registerInteractionCreateEvent(client: Client) {
  client.on("interactionCreate", async (interaction) => {
    // Stateless handlers, so check-in buttons keep working after a restart.
    // Every other button and modal is awaited by the command that sent it, so ignore those here.
    if (interaction.isButton()) {
      const meetingId = parseCheckinButtonId(interaction.customId);
      if (meetingId) {
        await handleCheckinButton(interaction, meetingId).catch((error) =>
          logger.error({ err: error, meetingId, discordUserId: interaction.user.id }, "Check-in button failed"),
        );
      }
      return;
    }
    if (interaction.isModalSubmit()) {
      const meetingId = parseCheckinModalId(interaction.customId);
      if (meetingId) {
        await handleCheckinModalSubmit(interaction, meetingId).catch((error) =>
          logger.error({ err: error, meetingId, discordUserId: interaction.user.id }, "Check-in submit failed"),
        );
      }
      return;
    }

    if (!interaction.isChatInputCommand()) return;

    const command = commands.get(interaction.commandName);
    if (!command) return;

    try {
      await command.execute(interaction);
    } catch (error) {
      logger.error({ err: error, command: interaction.commandName }, "Command execution failed");
      const errorMessage = error instanceof Error ? error.message : "Something went wrong.";
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp({ content: errorMessage, flags: MessageFlags.Ephemeral });
      } else {
        await interaction.reply({ content: errorMessage, flags: MessageFlags.Ephemeral });
      }
    }
  });
}
