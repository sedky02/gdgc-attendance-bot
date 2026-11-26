import type { ExpectedMember, MeetingType } from "@meeting-system/contracts";

interface ExpectedMemberSource {
  id: string;
  user: { bot: boolean; username: string };
  roles: { cache: ReadonlyMap<string, unknown> };
}

/**
 * Members expected to attend are whoever currently holds one of the type's
 * roles — snapshotted now so a role change next semester can't retroactively
 * rewrite this meeting's record. An empty role list means nobody is
 * specifically expected; anyone who attends shows up as unexpected. Holding
 * an excluded role overrides that: such members are never expected, though
 * they are still recorded if they attend.
 */
export function snapshotExpectedMembers(
  members: Iterable<ExpectedMemberSource>,
  guildId: string,
  meetingType: Pick<MeetingType, "roles" | "excludedRoles">,
): ExpectedMember[] {
  if (meetingType.roles.length === 0) {
    return [];
  }

  const expectedRoleIds = new Set(meetingType.roles.map((role) => role.roleId));
  const excludedRoleIds = new Set(meetingType.excludedRoles.map((role) => role.roleId));
  return [...members]
    .filter((member) => {
      if (member.user.bot) return false;
      const roleIds = [...member.roles.cache.keys()];
      return roleIds.some((roleId) => expectedRoleIds.has(roleId)) && !roleIds.some((roleId) => excludedRoleIds.has(roleId));
    })
    .map((member) => ({
      discordUserId: member.id,
      usernameSnapshot: member.user.username,
      roleIds: [...member.roles.cache.keys()].filter((roleId) => roleId !== guildId),
    }));
}
