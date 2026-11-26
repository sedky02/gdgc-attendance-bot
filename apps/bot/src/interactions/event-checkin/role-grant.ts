interface RoleGrantTarget {
  roles: {
    cache: { has(roleId: string): boolean };
    add(roleId: string, reason: string): Promise<unknown>;
  };
}

export type RoleGrantOutcome =
  | { status: "granted" }
  | { status: "already-had" }
  | { status: "failed"; reason: string };

const DISCORD_MISSING_PERMISSIONS = 50013;
const DISCORD_UNKNOWN_ROLE = 10011;
const DISCORD_UNKNOWN_MEMBER = 10007;

export function describeRoleGrantFailure(error: unknown): string {
  const code = typeof error === "object" && error !== null ? (error as { code?: unknown }).code : undefined;

  switch (code) {
    case DISCORD_MISSING_PERMISSIONS:
      return "I don't have permission to give that role. Ask an organiser to move my role above it.";
    case DISCORD_UNKNOWN_ROLE:
      return "That role no longer exists. Ask an organiser.";
    case DISCORD_UNKNOWN_MEMBER:
      return "I can't find you in this server any more.";
    default:
      return "Something went wrong giving you the role. Ask an organiser.";
  }
}

/** Never throws: a failed grant must not undo a check-in that was already saved. */
export async function grantEventRole(member: RoleGrantTarget | null, roleId: string, reason: string): Promise<RoleGrantOutcome> {
  if (!member) {
    return { status: "failed", reason: describeRoleGrantFailure({ code: DISCORD_UNKNOWN_MEMBER }) };
  }
  if (member.roles.cache.has(roleId)) {
    return { status: "already-had" };
  }
  try {
    await member.roles.add(roleId, reason);
    return { status: "granted" };
  } catch (error) {
    return { status: "failed", reason: describeRoleGrantFailure(error) };
  }
}
