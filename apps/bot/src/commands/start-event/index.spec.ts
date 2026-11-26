import { describe, expect, it } from "vitest";
import { PermissionFlagsBits } from "discord.js";
import { data } from "./index.js";

describe("/start-event command", () => {
  it("registers as a slash command named start-event", () => {
    expect(data.toJSON().name).toBe("start-event");
  });

  it("is gated to members who can manage events", () => {
    expect(data.toJSON().default_member_permissions).toBe(PermissionFlagsBits.ManageEvents.toString());
  });

  it("requires a title and a role", () => {
    const options = data.toJSON().options ?? [];

    expect(options.map((option) => [option.name, option.required])).toEqual([
      ["title", true],
      ["role", true],
    ]);
  });
});
