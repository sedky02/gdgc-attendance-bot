import { describe, expect, it } from "vitest";
import type { EventCheckin, MeetingReport } from "@meeting-system/contracts";
import { eventStatusEmbed } from "./event-status.embed.js";

const attendee = (discordUserId: string, displayNameSnapshot: string, leftAt: Date | null) =>
  ({
    discordUserId,
    displayNameSnapshot,
    sessions: [{ joinedAt: new Date("2026-08-16T19:00:00Z"), leftAt, source: "EVENT" }],
  }) as MeetingReport["attendance"][number];

const checkin = (discordUserId: string, name: string): EventCheckin => ({
  discordUserId,
  usernameSnapshot: name.toLowerCase(),
  name,
  email: `${name.toLowerCase()}@example.com`,
  checkedInAt: new Date("2026-08-16T19:05:00Z"),
});

function report(attendance: MeetingReport["attendance"]): MeetingReport {
  return { meeting: { status: "ACTIVE" }, attendance, absentees: [] } as unknown as MeetingReport;
}

describe("eventStatusEmbed", () => {
  const embed = eventStatusEmbed(
    "Intro to Git",
    report([attendee("1", "Aymen", null), attendee("2", "Sami", null), attendee("3", "Ali", new Date("2026-08-16T19:30:00Z"))]),
    [checkin("1", "Aymen Sedki"), checkin("3", "Ali Hassan")],
  ).toJSON();

  it("counts who is in the channel now and who has checked in", () => {
    expect(embed.description).toBe("Live · In the channel 2 · Checked in 2");
  });

  it("lists checked-in people by the name they entered", () => {
    expect(embed.fields?.[0]).toEqual({ name: "Checked in (2)", value: "Aymen Sedki\nAli Hassan" });
  });

  it("lists people in the channel who haven't checked in, leaving out anyone who already left", () => {
    expect(embed.fields?.[1]).toEqual({ name: "In the channel, not checked in (1)", value: "Sami" });
  });

  it("never includes an email address", () => {
    expect(JSON.stringify(embed)).not.toContain("@example.com");
  });

  it("says nobody when a list is empty", () => {
    const empty = eventStatusEmbed("Intro to Git", report([]), []).toJSON();

    expect(empty.fields?.map((field) => field.value)).toEqual(["_Nobody._", "_Nobody._"]);
  });
});
