import { GuildMember, MessageFlags, type ButtonInteraction, type ModalSubmitInteraction } from "discord.js";
import { apiClient } from "../../services/api-client.js";
import { errorEmbed } from "../../ui/embeds/error.embed.js";
import { successEmbed } from "../../ui/embeds/success.embed.js";
import { buildModal } from "../../ui/modals/text-input-modal.js";
import { replyWithError } from "../../ui/reply-error.js";
import { closeCheckinMessage } from "./checkin-message.js";
import { buildCheckinModalId, EMAIL_FIELD_ID, NAME_FIELD_ID } from "./custom-ids.js";
import { grantEventRole, type RoleGrantOutcome } from "./role-grant.js";
import { validateCheckinInput } from "./validate-checkin.js";

const LIVE_STATUSES = ["ACTIVE", "PAUSED"];

export async function handleCheckinButton(interaction: ButtonInteraction, meetingId: string): Promise<void> {
  // showModal must be the first response: Discord gives three seconds, so no API call before it.
  await interaction.showModal(
    buildModal({
      customId: buildCheckinModalId(meetingId),
      title: "Check in",
      fields: [
        { fieldId: NAME_FIELD_ID, label: "Name", maxLength: 100, placeholder: "Your full name" },
        { fieldId: EMAIL_FIELD_ID, label: "Email", maxLength: 254, placeholder: "you@example.com" },
      ],
    }),
  );
}

export async function handleCheckinModalSubmit(interaction: ModalSubmitInteraction, meetingId: string): Promise<void> {
  await interaction.deferReply({ flags: MessageFlags.Ephemeral });

  const input = validateCheckinInput(
    interaction.fields.getTextInputValue(NAME_FIELD_ID),
    interaction.fields.getTextInputValue(EMAIL_FIELD_ID),
  );
  if (!input.ok) {
    await interaction.editReply({ embeds: [errorEmbed(`${input.problems.join("\n")}\n\nPress **Check in** to try again.`)] });
    return;
  }

  try {
    const meeting = await apiClient.meetings.getById(meetingId);
    if (!meeting.event) {
      await interaction.editReply({ embeds: [errorEmbed("This isn't an event check-in.")] });
      return;
    }
    if (!LIVE_STATUSES.includes(meeting.status)) {
      await closeCheckinMessage(interaction.client, meeting, "This event has ended. Check-ins are closed.");
      await interaction.editReply({ embeds: [errorEmbed("This event has ended. Check-ins are closed.")] });
      return;
    }

    const entry = await apiClient.checkins.submit(meetingId, {
      discordUserId: interaction.user.id,
      usernameSnapshot: interaction.user.username,
      name: input.name,
      email: input.email,
      observedAt: new Date(),
    });

    const member = await findMember(interaction);
    const roleOutcome = await grantEventRole(member, meeting.event.roleId, `Checked in to ${meeting.event.title}`);

    await interaction.editReply({
      embeds: [successEmbed("You're checked in", `${entry.name} · ${entry.email}\n${describeRoleOutcome(roleOutcome, meeting.event.roleId)}`)],
    });
  } catch (error) {
    await replyWithError(interaction, error, { mode: "editReply", swallow: true, fallbackMessage: "Something went wrong. Try again in a moment." });
  }
}

async function findMember(interaction: ModalSubmitInteraction): Promise<GuildMember | null> {
  if (interaction.member instanceof GuildMember) {
    return interaction.member;
  }
  return (await interaction.guild?.members.fetch(interaction.user.id).catch(() => null)) ?? null;
}

function describeRoleOutcome(outcome: RoleGrantOutcome, roleId: string): string {
  switch (outcome.status) {
    case "granted":
      return `You now have the <@&${roleId}> role.`;
    case "already-had":
      return `You already had the <@&${roleId}> role.`;
    case "failed":
      return `Your check-in is saved, but I couldn't give you the role. ${outcome.reason}`;
  }
}
