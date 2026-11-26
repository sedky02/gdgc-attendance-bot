import { describe, expect, it } from "vitest";
import { describeRoles } from "./describe-meeting-type-roles.js";

const member = { roleId: "1", nameSnapshot: "Member" };
const board = { roleId: "2", nameSnapshot: "Board" };

describe("describeRoles", () => {
  it("lists expected roles only when nothing is excluded", () => {
    expect(describeRoles({ roles: [member], excludedRoles: [] })).toBe("Expected roles: Member");
  });

  it("adds an excluded roles line when some are excluded", () => {
    expect(describeRoles({ roles: [member], excludedRoles: [board] })).toBe(
      "Expected roles: Member\nExcluded roles: Board",
    );
  });

  it("explains that an empty expected list means everyone counts as expected", () => {
    expect(describeRoles({ roles: [], excludedRoles: [] })).toContain("anyone who attends counts as expected");
  });
});
