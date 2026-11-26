import { describe, expect, it } from "vitest";
import { snapshotExpectedMembers } from "./expected-members.js";

function member(id: string, roleIds: string[], options: { bot?: boolean } = {}) {
  return {
    id,
    user: { bot: options.bot ?? false, username: `user-${id}` },
    roles: { cache: new Map(roleIds.map((roleId) => [roleId, {}])) },
  };
}

const guildId = "guild-1";
const memberRole = { roleId: "role-member", nameSnapshot: "Member" };

describe("snapshotExpectedMembers", () => {
  it("expects members holding one of the type's roles and ignores the rest", () => {
    const result = snapshotExpectedMembers(
      [member("1", ["role-member"]), member("2", ["role-other"])],
      guildId,
      { roles: [memberRole], excludedRoles: [] },
    );

    expect(result).toEqual([{ discordUserId: "1", usernameSnapshot: "user-1", roleIds: ["role-member"] }]);
  });

  it("skips bots", () => {
    const result = snapshotExpectedMembers([member("1", ["role-member"], { bot: true })], guildId, { roles: [memberRole], excludedRoles: [] });

    expect(result).toEqual([]);
  });

  it("leaves the @everyone role out of the snapshotted role ids", () => {
    const result = snapshotExpectedMembers([member("1", [guildId, "role-member"])], guildId, { roles: [memberRole], excludedRoles: [] });

    expect(result[0].roleIds).toEqual(["role-member"]);
  });

  it("expects nobody when the type has no roles", () => {
    const result = snapshotExpectedMembers([member("1", ["role-member"])], guildId, { roles: [], excludedRoles: [] });

    expect(result).toEqual([]);
  });

  describe("excluded roles", () => {
    const boardRole = { roleId: "role-board", nameSnapshot: "Board" };

    it("does not expect a member who holds an excluded role even if they also hold an expected one", () => {
      const result = snapshotExpectedMembers(
        [member("1", ["role-member", "role-board"]), member("2", ["role-member"])],
        guildId,
        { roles: [memberRole], excludedRoles: [boardRole] },
      );

      expect(result.map((expected) => expected.discordUserId)).toEqual(["2"]);
    });

    it("behaves as before when no roles are excluded", () => {
      const result = snapshotExpectedMembers([member("1", ["role-member", "role-board"])], guildId, {
        roles: [memberRole],
        excludedRoles: [],
      });

      expect(result).toHaveLength(1);
    });
  });
});
