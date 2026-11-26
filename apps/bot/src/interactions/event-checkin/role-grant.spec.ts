import { describe, expect, it, vi } from "vitest";
import { describeRoleGrantFailure, grantEventRole } from "./role-grant.js";

function fakeMember(options: { hasRole?: boolean; addError?: unknown } = {}) {
  const add = vi.fn(async () => {
    if (options.addError) throw options.addError;
  });
  return { member: { roles: { cache: { has: () => options.hasRole ?? false }, add } }, add };
}

describe("grantEventRole", () => {
  it("adds the role and reports it granted", async () => {
    const { member, add } = fakeMember();

    expect(await grantEventRole(member, "role-1", "Checked in")).toEqual({ status: "granted" });
    expect(add).toHaveBeenCalledWith("role-1", "Checked in");
  });

  it("counts a member who already has the role as success without calling Discord", async () => {
    const { member, add } = fakeMember({ hasRole: true });

    expect(await grantEventRole(member, "role-1", "Checked in")).toEqual({ status: "already-had" });
    expect(add).not.toHaveBeenCalled();
  });

  it("returns a readable failure instead of throwing when the bot lacks permission", async () => {
    const { member } = fakeMember({ addError: { code: 50013 } });

    const outcome = await grantEventRole(member, "role-1", "Checked in");

    expect(outcome).toEqual({ status: "failed", reason: expect.stringContaining("move my role above it") });
  });

  it("fails readably when the member can't be found", async () => {
    expect(await grantEventRole(null, "role-1", "Checked in")).toMatchObject({ status: "failed" });
  });
});

describe("describeRoleGrantFailure", () => {
  it("explains a deleted role", () => {
    expect(describeRoleGrantFailure({ code: 10011 })).toContain("no longer exists");
  });

  it("falls back to a generic message for anything else", () => {
    expect(describeRoleGrantFailure(new Error("socket hang up"))).toContain("Ask an organiser");
  });
});
