import { describe, expect, it } from "vitest";
import { findEventSetupProblem } from "./event-setup-check.js";

const healthy = {
  guildId: "guild-1",
  role: { id: "role-1", managed: false, position: 3 },
  bot: { canManageRoles: true, topRolePosition: 10 },
  botCanPostInChannel: true,
};

describe("findEventSetupProblem", () => {
  it("finds nothing wrong with a role below the bot in a channel it can post in", () => {
    expect(findEventSetupProblem(healthy)).toBeNull();
  });

  it("rejects @everyone, whose role id is the guild id", () => {
    expect(findEventSetupProblem({ ...healthy, role: { ...healthy.role, id: "guild-1" } })).toContain("@everyone");
  });

  it("rejects an integration-managed role", () => {
    expect(findEventSetupProblem({ ...healthy, role: { ...healthy.role, managed: true } })).toContain("managed");
  });

  it("requires the Manage Roles permission", () => {
    expect(findEventSetupProblem({ ...healthy, bot: { ...healthy.bot, canManageRoles: false } })).toContain("Manage Roles");
  });

  it("rejects a role at or above the bot's highest role", () => {
    expect(findEventSetupProblem({ ...healthy, role: { ...healthy.role, position: 10 } })).toContain("above the event role");
    expect(findEventSetupProblem({ ...healthy, role: { ...healthy.role, position: 11 } })).toContain("above the event role");
  });

  it("requires the bot to be able to post in the channel", () => {
    expect(findEventSetupProblem({ ...healthy, botCanPostInChannel: false })).toContain("post in this channel");
  });
});
