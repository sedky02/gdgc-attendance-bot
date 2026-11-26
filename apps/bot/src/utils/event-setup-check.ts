interface EventSetupFacts {
  guildId: string;
  role: { id: string; managed: boolean; position: number };
  bot: { canManageRoles: boolean; topRolePosition: number };
  botCanPostInChannel: boolean;
}

/**
 * Everything that would make a check-in silently useless is checked before
 * the event exists: a role the bot can't hand out, or a channel it can't post in.
 * Returns the first problem as a message for the manager, or null if all is well.
 */
export function findEventSetupProblem(facts: EventSetupFacts): string | null {
  if (facts.role.id === facts.guildId) {
    return "@everyone can't be the event role. Pick a specific role.";
  }
  if (facts.role.managed) {
    return "That role is managed by an integration, so I can't hand it out. Pick another role.";
  }
  if (!facts.bot.canManageRoles) {
    return "I need the Manage Roles permission to give out the event role.";
  }
  if (facts.bot.topRolePosition <= facts.role.position) {
    return "My highest role must be above the event role. Move my role up in Server Settings → Roles.";
  }
  if (!facts.botCanPostInChannel) {
    return "I can't post in this channel. I need View Channel, Send Messages and Embed Links here.";
  }
  return null;
}
