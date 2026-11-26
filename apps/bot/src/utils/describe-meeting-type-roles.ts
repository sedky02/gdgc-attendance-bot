import type { MeetingType } from "@meeting-system/contracts";

export function describeRoles(meetingType: Pick<MeetingType, "roles" | "excludedRoles">): string {
  const expected =
    meetingType.roles.length > 0
      ? `Expected roles: ${meetingType.roles.map((role) => role.nameSnapshot).join(", ")}`
      : "No expected roles set — anyone who attends counts as expected.";

  if (meetingType.excludedRoles.length === 0) {
    return expected;
  }
  return `${expected}\nExcluded roles: ${meetingType.excludedRoles.map((role) => role.nameSnapshot).join(", ")}`;
}
