import {
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType,
  MessageFlags,
  RoleSelectMenuBuilder,
  type MessageComponentInteraction,
  type RepliableInteraction,
  type RoleSelectMenuInteraction,
} from "discord.js";

interface PromptRoleSelectOptions {
  customId: string;
  content: string;
  placeholder: string;
  minValues?: number;
  maxValues?: number;
  /** Omit entirely to leave the menu with no pre-selected roles — passing
   * `[]` explicitly still calls `setDefaultRoles([])`, which is not quite
   * the same payload as never calling it. */
  defaultRoleIds?: string[];
  timeoutMs: number;
}

/**
 * Sends a role-select-menu prompt and awaits the pick, scoped to the user
 * who triggered `interaction`. Returns the raw resolved interaction — the
 * caller still does its own `.roles.values()` → API call → `.update()`,
 * since those differ per command. Rejects on timeout.
 */
export async function promptRoleSelect(
  interaction: RepliableInteraction,
  opts: PromptRoleSelectOptions,
): Promise<RoleSelectMenuInteraction> {
  const builder = new RoleSelectMenuBuilder()
    .setCustomId(opts.customId)
    .setPlaceholder(opts.placeholder)
    .setMinValues(opts.minValues ?? 1)
    .setMaxValues(opts.maxValues ?? 25);

  if (opts.defaultRoleIds !== undefined) {
    builder.setDefaultRoles(opts.defaultRoleIds);
  }

  const row = new ActionRowBuilder<RoleSelectMenuBuilder>().addComponents(builder);

  await interaction.reply({ content: opts.content, components: [row], flags: MessageFlags.Ephemeral });
  const promptMessage = await interaction.fetchReply();

  return promptMessage.awaitMessageComponent({
    filter: (i) => i.customId === opts.customId && i.user.id === interaction.user.id,
    componentType: ComponentType.RoleSelect,
    time: opts.timeoutMs,
  });
}

interface PromptExcludedRolesOptions {
  selectId: string;
  noExclusionsButtonId: string;
  content: string;
  defaultRoleIds?: string[];
  timeoutMs: number;
}

interface ExcludedRolesChoice {
  /** The component interaction that carried the answer; reply to this one. */
  interaction: MessageComponentInteraction;
  roles: { id: string; name: string }[];
}

/**
 * Turns the message that carried `interaction` into an optional "roles to
 * exclude" prompt. A Discord select can't be submitted empty, so a separate
 * button is the explicit way to say "none".
 */
export async function promptExcludedRoles(
  interaction: RoleSelectMenuInteraction,
  opts: PromptExcludedRolesOptions,
): Promise<ExcludedRolesChoice> {
  const select = new RoleSelectMenuBuilder()
    .setCustomId(opts.selectId)
    .setPlaceholder("Select roles to exclude (optional)")
    .setMinValues(0)
    .setMaxValues(25);
  if (opts.defaultRoleIds && opts.defaultRoleIds.length > 0) {
    select.setDefaultRoles(opts.defaultRoleIds);
  }

  const noExclusions = new ButtonBuilder()
    .setCustomId(opts.noExclusionsButtonId)
    .setLabel("No exclusions")
    .setStyle(ButtonStyle.Secondary);

  await interaction.update({
    content: opts.content,
    components: [
      new ActionRowBuilder<RoleSelectMenuBuilder>().addComponents(select),
      new ActionRowBuilder<ButtonBuilder>().addComponents(noExclusions),
    ],
  });

  const answer = await interaction.message.awaitMessageComponent({
    filter: (i) =>
      (i.customId === opts.selectId || i.customId === opts.noExclusionsButtonId) && i.user.id === interaction.user.id,
    time: opts.timeoutMs,
  });

  return {
    interaction: answer,
    roles: answer.isRoleSelectMenu() ? [...answer.roles.values()] : [],
  };
}
